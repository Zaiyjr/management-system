"use client";

import { useState, useEffect , useRef} from "react";
import { supabase } from "../../lib/supabase";
import {
  ScanBarcode, Trash2, Printer, Plus, Minus,
  ArrowLeft, Package, RefreshCcw, Search, ShoppingCart, CheckCircle2, FileText
} from "lucide-react";
import Link from "next/link";
import Swal from "sweetalert2";
import { Html5QrcodeScanner } from "html5-qrcode";

export default function DispatchPage() {
  const [cart, setCart] = useState<any[]>([]);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [exchangeRate, setExchangeRate] = useState<number>(750);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ຄົ້ນຫາສິນຄ້າແບບ Real-time
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.length > 1) {
        const { data } = await supabase
          .from("products")
          .select("*")
          .ilike("name", `%${searchQuery}%`)
          .limit(5);
        setSearchResults(data || []);
      } else {
        setSearchResults([]);
      }
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // ລະບົບ QR/Barcode Scanner
  useEffect(() => {
    let scanner: Html5QrcodeScanner | null = null;
    if (isScannerOpen) {
      scanner = new Html5QrcodeScanner("reader", { fps: 10, qrbox: 250 }, false);
      scanner.render(async (text) => {
        await handleAddByBarcode(text);
        setIsScannerOpen(false);
        scanner?.clear();
      }, () => {});
    }
    return () => { scanner?.clear().catch(() => {}); };
  }, [isScannerOpen]);

  const addToCart = (product: any, qty: number = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) => item.id === product.id ? { ...item, qty: item.qty + qty } : item);
      }
      return [...prev, { ...product, qty, price_thb: product.sale_price || 0 }];
    });
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleAddByBarcode = async (barcode: string) => {
    const { data: product } = await supabase.from("products").select("*").eq("barcode", barcode).single();
    if (product) {
      addToCart(product);
    } else {
      promptAddNewProduct(barcode);
    }
  };

  const promptAddNewProduct = async (barcode?: string) => {
    const { value: formValues } = await Swal.fire({
      title: `<span class="font-sans text-xl font-black">📦 ເພີ່ມສິນຄ້າໃໝ່</span>`,
      html: `
        <div class="text-left font-sans p-2">
          <label class="text-[10px] font-bold text-slate-400 uppercase">ຊື່ສິນຄ້າ</label>
          <input id="swal-name" class="swal2-input !m-0 !mt-1 !mb-4 !w-full !rounded-xl !text-sm" placeholder="ຕົວຢ່າງ: ເສື້ອຜ້າ">
          
          <div class="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label class="text-[10px] font-bold text-slate-400 uppercase">ລາຄາຂາຍ (฿)</label>
              <input id="swal-price" type="number" class="swal2-input !m-0 !mt-1 !w-full !rounded-xl !text-sm" placeholder="0">
            </div>
            <div>
              <label class="text-[10px] font-bold text-slate-400 uppercase">ຫົວໜ່ວຍ</label>
              <input id="swal-unit" class="swal2-input !m-0 !mt-1 !w-full !rounded-xl !text-sm" value="ອັນ">
            </div>
          </div>

          <label class="text-[10px] font-bold text-slate-400 uppercase">ຈຳນວນ</label>
          <input id="swal-qty" type="number" class="swal2-input !m-0 !mt-1 !w-full !rounded-xl !text-sm" value="1">
        </div>
      `,
      confirmButtonText: "ເພີ່ມເຂົ້າກະຕ່າ",
      confirmButtonColor: "#0284c7",
      preConfirm: () => {
        const name = (document.getElementById("swal-name") as HTMLInputElement).value;
        const price = (document.getElementById("swal-price") as HTMLInputElement).value;
        const unit = (document.getElementById("swal-unit") as HTMLInputElement).value;
        const qty = (document.getElementById("swal-qty") as HTMLInputElement).value;
        if (!name || !price || !qty) return Swal.showValidationMessage("ກະລຸນາກອກຂໍ້ມູນໃຫ້ຄົບ");
        return { 
          name, 
          sale_price: Number(price), 
          unit_type: unit, 
          qty: Number(qty),
          barcode: barcode || `MANUAL-${Date.now()}` 
        };
      }
    });

    if (formValues) {
      const newTempItem = { 
        id: Date.now(), 
        name: formValues.name, 
        sale_price: formValues.sale_price, 
        unit_type: formValues.unit_type,
        barcode: formValues.barcode,
        isNew: true 
      };
      addToCart(newTempItem, formValues.qty);
    }
  };

  const totalTHB = cart.reduce((acc, item) => acc + (item.price_thb * item.qty), 0);
  const totalLAK = totalTHB * exchangeRate;

  const handleProcessOrder = async () => {
    if (cart.length === 0) return;
    setLoading(true);
    Swal.fire({ title: "ກຳລັງບັນທຶກ...", didOpen: () => Swal.showLoading() });

    try {
      const { data: order, error: orderErr } = await supabase
        .from("orders")
        .insert([{ 
            total_amount_thb: totalTHB, 
            total_amount_lak: totalLAK, 
            exchange_rate: exchangeRate, 
            status: "completed" 
        }]).select().single();
      if (orderErr) throw orderErr;

      for (const item of cart) {
        await supabase.from("order_items").insert({
          order_id: order.id,
          product_name: item.name,
          qty: item.qty,
          price_thb: item.price_thb,
          unit_type: item.unit_type,
          total_lak: item.price_thb * item.qty * exchangeRate
        });

        if (item.isNew) {
          await supabase.from("products").insert({
            name: item.name,
            sale_price: item.price_thb,
            unit_type: item.unit_type,
            barcode: item.barcode,
            quantity: 0
          });
        }
      }

      Swal.close();
      window.print();
      await Swal.fire({ icon: "success", title: "ຂາຍສຳເລັດ", timer: 1500, showConfirmButton: false });
      setCart([]);
    } catch (e: any) {
      Swal.fire("ຜິດພາດ", e.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .bill-area, .bill-area * { visibility: visible; }
          .bill-area { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none; border: none; }
          .no-print { display: none !important; }
        }
      `}</style>

      <header className="no-print sticky top-0 z-50 bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-4">
          <Link href="/" className="p-2.5 hover:bg-slate-100 rounded-2xl text-slate-500 transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="text-lg font-black tracking-tighter italic uppercase text-slate-800">
            Thai-Lao <span className="text-sky-600">POS</span>
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-100 px-4 py-2 rounded-2xl border flex items-center gap-3">
            <RefreshCcw size={14} className="text-sky-500" />
            <input 
              type="number" value={exchangeRate} 
              onChange={(e) => setExchangeRate(Number(e.target.value))}
              className="w-16 bg-transparent font-black text-sky-600 outline-none text-center"
            />
          </div>
          <button onClick={() => setIsScannerOpen(!isScannerOpen)} className="bg-slate-900 text-white p-3 rounded-2xl active:scale-95 transition-all">
            <ScanBarcode size={20} />
          </button>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6 no-print">
          <div className="relative">
            <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400">
              <Search size={20} />
            </div>
            <input
  ref={searchInputRef}
  type="text"
  placeholder="ຄົ້ນຫາສິນຄ້າ ຫຼື ຍິງບາໂຄດ..."
  value={searchQuery}
  onChange={(e) => setSearchQuery(e.target.value)}
  onKeyDown={async (e) => {
    if (e.key === "Enter") {
      await handleAddByBarcode(searchQuery);
      setSearchQuery(""); // ລ້າງຄ່າຫຼັງຍິງແລ້ວ
    }
  }}
  className="w-full bg-white p-5 pl-14 rounded-[2rem] shadow-sm border-2 border-transparent focus:border-sky-500 outline-none font-bold transition-all"
/>
            {searchResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-3xl shadow-2xl border z-40">
                {searchResults.map(p => (
                  <button key={p.id} onClick={() => addToCart(p)} className="w-full p-4 hover:bg-sky-50 flex justify-between items-center border-b last:border-0">
                    <div className="text-left">
                      <p className="font-black text-slate-800 uppercase text-sm">{p.name}</p>
                      <p className="text-[10px] text-slate-400">{p.barcode}</p>
                    </div>
                    <span className="text-sky-600 font-black">{p.sale_price} ฿</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {isScannerOpen && <div id="reader" className="rounded-[2rem] overflow-hidden border-4 border-slate-900"></div>}

          <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border">
            <h2 className="font-black text-slate-800 flex items-center gap-3 uppercase mb-6">
              <ShoppingCart size={20} className="text-sky-600"/> ລາຍການໃນກະຕ່າ ({cart.length})
            </h2>
            <div className="space-y-4">
              {cart.length === 0 ? (
                <div className="py-20 text-center opacity-20"><Package size={60} className="mx-auto" /><p className="font-bold uppercase text-xs mt-2">Empty Cart</p></div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 p-4 bg-slate-50 rounded-3xl border group transition-all">
                    <div className="flex-1">
                      <p className="font-black text-slate-800 text-sm uppercase">{item.name}</p>
                      <p className="text-[10px] font-black text-sky-500">{item.price_thb} ฿ / {item.unit_type}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center bg-white rounded-2xl border p-1">
                        <button onClick={() => item.qty > 1 && setCart(cart.map(i => i.id === item.id ? {...i, qty: i.qty - 1} : i))} className="p-2 text-slate-400"><Minus size={14}/></button>
                        <span className="w-8 text-center font-black text-sm">{item.qty}</span>
                        <button onClick={() => setCart(cart.map(i => i.id === item.id ? {...i, qty: i.qty + 1} : i))} className="p-2 text-slate-400"><Plus size={14}/></button>
                      </div>
                      <div className="w-24 text-right font-black text-slate-800 text-sm">{(item.price_thb * item.qty * exchangeRate).toLocaleString()} ₭</div>
                      <button onClick={() => setCart(cart.filter(i => i.id !== item.id))} className="text-slate-300 hover:text-red-500 p-2"><Trash2 size={18}/></button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
         <div className="bill-area bg-white rounded-[2.5rem] p-8 shadow-xl border relative">
  {/* Receipt Header */}
  <div className="text-center pb-6 border-b-2 border-dashed border-slate-200">
    <h2 className="text-xl font-black italic uppercase text-slate-800">
      Thai-Lao <span className="text-sky-600">Logistic</span>
    </h2>
    <p className="text-[10px] font-bold text-slate-400 uppercase mt-1 tracking-widest">Receipt & Invoice</p>
  </div>

  {/* Receipt Items Table */}
  <div className="py-6 space-y-4 min-h-[350px]">
    <div className="flex text-[10px] font-black text-slate-300 uppercase px-2 border-b pb-2">
      <span className="flex-1">ຄຳອະທິບາຍ (Description)</span>
      <span className="w-24 text-center">ຈຳນວນ (Qty)</span>
      <span className="w-24 text-right">ລວມ (LAK)</span>
    </div>
    
    {cart.map((item) => (
      <div key={item.id} className="flex items-start text-[11px] px-2 font-bold uppercase group">
        {/* ຊື່ສິນຄ້າ ແລະ ລາຄາຕໍ່ໜ່ວຍ */}
        <div className="flex-1">
          <p className="text-slate-800 leading-tight">{item.name}</p>
          <p className="text-[9px] text-slate-400 mt-0.5">@{item.price_thb.toLocaleString()} ฿</p>
        </div>

        {/* ຈຳນວນ + ຫົວໜ່ວຍ */}
        <span className="w-24 text-center text-slate-600">
          {item.qty} <span className="text-[9px] text-slate-400 font-medium">{item.unit_type || 'ອັນ'}</span>
        </span>

        {/* ລາຄາລວມເປັນກີບ */}
        <span className="w-24 text-right text-slate-900 font-black">
          {(item.price_thb * item.qty * exchangeRate).toLocaleString()}
        </span>
      </div>
    ))}
  </div>

  {/* Receipt Summary */}
  <div className="pt-6 border-t-4 border-slate-900 space-y-3">
    <div className="flex justify-between items-center text-slate-500 px-2">
      <span className="text-[10px] font-black uppercase tracking-tighter">Total Amount (THB)</span>
      <span className="font-black text-md">{totalTHB.toLocaleString()} ฿</span>
    </div>
    
    <div className="bg-sky-600 text-white p-5 rounded-[1.5rem] shadow-lg shadow-sky-100 flex justify-between items-center">
      <div>
        <span className="text-[9px] font-black uppercase opacity-80 block mb-1">ຍອດລວມທັງໝົດ</span>
        <span className="text-[10px] font-black uppercase">Total LAK</span>
      </div>
      <span className="text-3xl font-black tracking-tighter">
        {totalLAK.toLocaleString()} <span className="text-sm font-medium">₭</span>
      </span>
    </div>
  </div>

  {/* Receipt Footer */}
  <div className="mt-8 text-center opacity-30">
    <p className="text-[8px] font-black uppercase tracking-[0.3em]">--- Thank You ---</p>
  </div>
</div>

          <div className="no-print grid grid-cols-1 gap-4">
            <button 
              onClick={handleProcessOrder} 
              disabled={cart.length === 0 || loading}
              className="h-16 bg-slate-900 text-white rounded-3xl font-black flex items-center justify-center gap-3 shadow-xl active:scale-95 disabled:opacity-50"
            >
              <Printer size={20} /> PRINT & SAVE
            </button>
            
            <div className="flex gap-4">
              <button 
                onClick={() => window.print()}
                disabled={cart.length === 0}
                className="flex-1 h-14 bg-white border-2 border-slate-200 text-slate-700 rounded-2xl font-black text-xs flex items-center justify-center gap-2"
              >
                <FileText size={18} className="text-sky-600" /> SAVE PDF
              </button>
              <button 
                onClick={() => { if(confirm("Reset cart?")) setCart([]); }}
                className="w-20 h-14 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center border border-red-100"
              >
                <Trash2 size={20} />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}