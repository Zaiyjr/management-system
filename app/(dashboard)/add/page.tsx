"use client";
import { useState } from 'react';
import { supabase } from "../../../lib/supabase";
import { useRouter } from 'next/navigation';
import { 
  Plus, Trash2, Save, ArrowLeft, Loader2, 
  CreditCard, User, AlertCircle, ShoppingBag,
  TrendingUp, Coins, CalendarDays, Truck
} from 'lucide-react';
import Link from 'next/link';
import Swal from 'sweetalert2';

export default function AddOrderGroup() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  const [orderHeader, setOrderHeader] = useState({
    customer_name: '',
    order_date: new Date().toISOString().split('T')[0],
    total_shipping_thb: 0,
    paid_amount_thb: 0,
    transfer_fee_thb: 0,
  });

  const [items, setItems] = useState([{ product_name: 'ສິນຄ້າຕາມບິນ', price_thb: 0, selling_price_thb: 0 }]);

  const addNewItem = () => setItems([...items, { product_name: 'ສິນຄ້າຕາມບິນ', price_thb: 0, selling_price_thb: 0 }]);
  const removeItem = (index: number) => items.length > 1 && setItems(items.filter((_, i) => i !== index));
  
  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...items] as any;
    newItems[index][field] = value;
    setItems(newItems);
  };

  // Logic ຄິດໄລ່ທັງໝົດ
  const totalProductCost = items.reduce((acc, item) => acc + (Number(item.price_thb) || 0), 0);
  const totalCostThb = totalProductCost + (Number(orderHeader.total_shipping_thb) || 0) + (Number(orderHeader.transfer_fee_thb) || 0);
  const totalSellingPrice = items.reduce((acc, item) => acc + (Number(item.selling_price_thb) || 0), 0);
  const totalNetProfitThb = totalSellingPrice - totalCostThb;
  const pendingAmount = totalSellingPrice - (Number(orderHeader.paid_amount_thb) || 0);

  const isInvalid = items.some(item => item.price_thb <= 0 || item.selling_price_thb <= 0);

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => e.target.select();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isInvalid) {
      Swal.fire({ title: 'ຂໍ້ມູນບໍ່ຄົບ', text: 'ກະລຸນາປ້ອນຕົ້ນທຶນ ແລະ ລາຄາຂາຍໃຫ້ຄົບ', icon: 'warning' });
      return;
    }
    setLoading(true);
    const finalName = orderHeader.customer_name.trim() || "ລູກຄ້າທົ່ວໄປ";

    try {
      const { data: order, error: oErr } = await supabase.from('orders').insert([{
        customer_name: finalName,
        order_date: new Date(orderHeader.order_date).toISOString(),
        total_shipping_thb: orderHeader.total_shipping_thb,
        paid_amount_thb: orderHeader.paid_amount_thb,
        transfer_fee_thb: orderHeader.transfer_fee_thb,
        exchange_rate: 1, 
      }]).select().single();
      if (oErr) throw oErr;

      const itemsToInsert = items.map(item => ({ ...item, order_id: order.id }));
      const { error: iErr } = await supabase.from('order_items').insert(itemsToInsert);
      if (iErr) throw iErr;

      await Swal.fire({ title: 'ສຳເລັດ!', text: `ບັນທຶກບິນຂອງ ${finalName} ແລ້ວ`, icon: 'success', timer: 1500, showConfirmButton: false });
      router.push('/');
      router.refresh();
    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="p-4 max-w-2xl mx-auto pb-44 bg-[#F8FAFC] min-h-screen font-sans">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 text-slate-400 hover:text-sky-500 transition-all">
          <ArrowLeft size={20}/>
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight italic uppercase">New <span className="text-sky-600">Order</span></h1>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none mt-1">ສ້າງລາຍການຮັບສັ່ງເຄື່ອງໃໝ່</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Customer Info */}
        <div className="bg-white p-6 rounded-[35px] shadow-sm border border-slate-100 space-y-5">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
              <User size={12} className="text-sky-500" /> ຊື່ລູກຄ້າ
            </label>
            <input 
              type="text" 
              placeholder="ປ້ອນຊື່ລູກຄ້າ..." 
              className="w-full bg-slate-50 p-4 rounded-[20px] border-2 border-transparent focus:border-sky-100 focus:bg-white font-bold text-slate-800 outline-none transition-all"
              value={orderHeader.customer_name}
              onChange={e => setOrderHeader({...orderHeader, customer_name: e.target.value})}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                <CalendarDays size={12}/> ວັນທີ
              </label>
              <input type="date" value={orderHeader.order_date} className="w-full bg-slate-50 p-4 rounded-[20px] border-none font-bold text-slate-600 outline-none" onChange={e => setOrderHeader({...orderHeader, order_date: e.target.value})} />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                <Truck size={12}/> ຄ່າສົ່ງໄທ (฿)
              </label>
              <input 
                type="number" 
                inputMode="decimal"
                onFocus={handleFocus}
                placeholder="0" 
                className="w-full bg-slate-50 p-4 rounded-[20px] border-none font-black text-sky-600 outline-none" 
                onChange={e => setOrderHeader({...orderHeader, total_shipping_thb: Number(e.target.value)})} 
              />
            </div>
          </div>
        </div>

        {/* Step 2: Financial Summary Card */}
        <div className="bg-slate-900 p-8 rounded-[40px] text-white shadow-2xl relative overflow-hidden border border-slate-800">
          <div className="grid grid-cols-2 gap-6 relative z-10">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <Coins size={12} className="text-amber-400"/> ຄ່າຈ້າງໂອນ
              </label>
              <input 
                type="number" 
                inputMode="decimal"
                onFocus={handleFocus}
                placeholder="0" 
                className="w-full bg-white/5 p-4 rounded-2xl border border-white/10 outline-none font-black text-xl text-white focus:bg-white/10 transition-all" 
                onChange={e => setOrderHeader({...orderHeader, transfer_fee_thb: Number(e.target.value)})} 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <CreditCard size={12} className="text-emerald-400"/> ໂອນແລ້ວ
              </label>
              <input 
                type="number" 
                inputMode="decimal"
                onFocus={handleFocus}
                placeholder="0" 
                className="w-full bg-white/5 p-4 rounded-2xl border border-white/10 outline-none font-black text-xl text-white focus:bg-white/10 transition-all" 
                onChange={e => setOrderHeader({...orderHeader, paid_amount_thb: Number(e.target.value)})} 
              />
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-white/5 flex justify-between items-end relative z-10">
             <div>
               <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">ຍອດຄ້າງຈ່າຍ</p>
               <p className={`text-3xl font-black tracking-tighter ${pendingAmount > 0 ? 'text-orange-400' : 'text-emerald-400'}`}>
                 {pendingAmount.toLocaleString()} <span className="text-sm">฿</span>
               </p>
             </div>
             <div className="text-right">
               <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">ຕົ້ນທຶນລວມທັງໝົດ</p>
               <p className="text-xl font-black text-slate-300">{totalCostThb.toLocaleString()} ฿</p>
             </div>
          </div>
          {/* Subtle Glow */}
          <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-sky-500/10 rounded-full blur-[80px]"></div>
        </div>

        {/* Step 3: Items List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
              <ShoppingBag size={14}/> ລາຍການ ({items.length})
            </h2>
            <button type="button" onClick={addNewItem} className="text-sky-600 font-black text-[10px] flex items-center gap-1 bg-sky-50 px-4 py-2 rounded-full hover:bg-sky-600 hover:text-white transition-all uppercase tracking-widest">
              <Plus size={14}/> ເພີ່ມລາຍການ
            </button>
          </div>
          
          {items.map((item, index) => (
            <div key={index} className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm relative group animate-in slide-in-from-bottom-4 transition-all hover:border-sky-200">
              <div className="mb-4">
                <input 
                  type="text" 
                  value={item.product_name}
                  onFocus={handleFocus}
                  placeholder="ຊື່ສິນຄ້າ..."
                  className="w-full bg-transparent border-b-2 border-dashed border-slate-100 py-2 font-black text-slate-700 focus:border-sky-300 outline-none text-base uppercase tracking-tight"
                  onChange={e => updateItem(index, 'product_name', e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-400 uppercase ml-1">ຕົ້ນທຶນ (Cost)</label>
                  <input 
                    type="number" 
                    inputMode="decimal"
                    onFocus={handleFocus}
                    className={`w-full p-4 rounded-[20px] font-black outline-none text-xl transition-all ${item.price_thb <= 0 ? 'bg-rose-50 text-rose-500' : 'bg-slate-50 text-slate-700'}`} 
                    onChange={e => updateItem(index, 'price_thb', Number(e.target.value))} 
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-sky-500 uppercase ml-1">ລາຄາຂາຍ (Sale)</label>
                  <input 
                    type="number" 
                    inputMode="decimal"
                    onFocus={handleFocus}
                    className={`w-full p-4 rounded-[20px] font-black outline-none text-xl transition-all ${item.selling_price_thb <= 0 ? 'bg-rose-50 text-rose-500' : 'bg-sky-50 text-sky-600'}`} 
                    onChange={e => updateItem(index, 'selling_price_thb', Number(e.target.value))} 
                  />
                </div>
              </div>

              {/* Individual Profit Badge */}
              <div className="mt-4 flex justify-between items-center bg-slate-50 p-3 rounded-2xl border border-slate-100/50">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">ກຳໄລລາຍການນີ້:</span>
                <span className={`text-sm font-black ${(item.selling_price_thb - item.price_thb) > 0 ? 'text-emerald-500' : 'text-rose-400'}`}>
                  {(item.selling_price_thb - item.price_thb).toLocaleString()} ฿
                </span>
              </div>

              {items.length > 1 && (
                <button type="button" onClick={() => removeItem(index)} className="absolute -top-2 -right-2 bg-white text-rose-400 p-2.5 rounded-2xl shadow-lg border border-rose-50 hover:bg-rose-500 hover:text-white transition-all">
                  <Trash2 size={16}/>
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Floating Bottom Bar */}
        <div className="relative z-50">
          <div className="max-w-2xl mx-auto bg-slate-900/90 backdrop-blur-2xl p-4 rounded-[30px] shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/10 flex items-center justify-between gap-4 text-white">
             <div className="px-4">
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1 flex items-center gap-1">
                  <TrendingUp size={10} className="text-emerald-400"/> Total Profit
                </p>
                <p className={`text-2xl font-black tracking-tighter ${totalNetProfitThb >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {totalNetProfitThb.toLocaleString()} <span className="text-xs opacity-50 font-medium">฿</span>
                </p>
             </div>
             <button 
                type="submit" 
                disabled={loading || isInvalid} 
                className={`h-16 px-10 rounded-[22px] font-black flex items-center gap-3 transition-all ${isInvalid ? 'bg-white/5 text-white/20' : 'bg-sky-500 text-white shadow-xl shadow-sky-500/20 active:scale-95 hover:bg-sky-400'}`}
             >
                {loading ? <Loader2 className="animate-spin" /> : (isInvalid ? <AlertCircle size={22}/> : <Save size={24} />)}
                <span className="font-black uppercase tracking-widest text-xs">{loading ? "Saving..." : "ບັນທຶກບິນ"}</span>
             </button>
          </div>
        </div>
      </form>
    </main>
  );
}