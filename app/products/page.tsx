"use client";

import { useEffect, useState } from 'react';
import { supabase } from "@/lib/supabase";
import { 
  Search, Package, ArrowLeft, 
  Edit3, Trash2, Plus, Box, ScanBarcode, X, 
  History, ShoppingBag, DollarSign, ChevronRight
} from 'lucide-react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import { Html5QrcodeScanner } from "html5-qrcode";

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    let scanner: Html5QrcodeScanner | null = null;
    if (isScannerOpen) {
      scanner = new Html5QrcodeScanner("reader", { fps: 10, qrbox: 250 }, false);
      scanner.render(
        (decodedText) => {
          setSearchTerm(decodedText);
          setIsScannerOpen(false);
          scanner?.clear();
        },
        () => {}
      );
    }
    return () => { scanner?.clear().catch(() => {}); };
  }, [isScannerOpen]);

  async function fetchProducts() {
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error("Error fetching:", error);
    } else {
      setProducts(data || []);
    }
    setLoading(false);
  }

  const filteredProducts = products.filter(pd => 
    pd.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    pd.barcode?.includes(searchTerm)
  );

  const handleDelete = async (id: string, name: string) => {
    const result = await Swal.fire({
      title: 'ຢືນຢັນການລຶບ?',
      text: `ທ່ານຕ້ອງການລຶບລາຍການ "${name}" ອອກຈາກລະບົບແທ້ບໍ່?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'ລຶບລາຍການ',
      cancelButtonText: 'ຍົກເລີກ',
    
    });

    if (result.isConfirmed) {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) {
        Swal.fire('Error', 'ບໍ່ສາມາດລຶບໄດ້', 'error');
      } else {
        setProducts(products.filter(p => p.id !== id));
        Swal.fire({ title: 'ສຳເລັດ', text: 'ລຶບຂໍ້ມູນຮຽບຮ້ອຍແລ້ວ', icon: 'success', timer: 1500, showConfirmButton: false });
      }
    }
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC]">
      <div className="w-12 h-12 border-4 border-sky-100 border-t-sky-600 rounded-full animate-spin"></div>
      <p className="mt-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ກຳລັງໂຫຼດສາງສິນຄ້າ...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 font-sans">
      {/* Header Section */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-slate-100 sticky top-0 z-50 p-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2.5 hover:bg-slate-50 rounded-2xl text-slate-400 transition-all active:scale-90">
              <ArrowLeft size={22} />
            </Link>
            <div>
              <h1 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2 uppercase italic">
                Inventory <span className="text-sky-600">Stock</span>
              </h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">ຈັດການສິນຄ້າໃນສາງ</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-80 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-sky-500 transition-colors" size={18} />
              <input 
                type="text"
                placeholder="ຄົ້ນຫາຊື່ ຫຼື ບາໂຄດ..."
                className="w-full pl-11 pr-10 py-3 bg-slate-50 rounded-2xl outline-none text-sm font-bold border-2 border-transparent focus:border-sky-200 focus:bg-white transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-600">
                  <X size={18} />
                </button>
              )}
            </div>
            
            <button 
              onClick={() => setIsScannerOpen(!isScannerOpen)}
              className={`p-3 rounded-2xl transition-all ${isScannerOpen ? 'bg-red-500 text-white shadow-lg' : 'bg-slate-900 text-white hover:bg-slate-800 shadow-lg shadow-slate-200'}`}
            >
              <ScanBarcode size={22} />
            </button>

            <button className="bg-sky-600 hover:bg-sky-700 text-white p-3 rounded-2xl shadow-lg shadow-sky-100 transition-all active:scale-95">
              <Plus size={22} />
            </button>
          </div>
        </div>

        {/* Scanner Panel */}
        {isScannerOpen && (
          <div className="mt-4 max-w-md mx-auto overflow-hidden rounded-[32px] border-4 border-slate-900 shadow-2xl animate-in zoom-in duration-300">
            <div id="reader"></div>
          </div>
        )}
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8">
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((pd) => (
              <div key={pd.id} className="group bg-white border border-slate-100 rounded-[35px] p-6 hover:shadow-xl hover:shadow-sky-100/50 transition-all duration-300 relative overflow-hidden">
                
                {/* Header Action */}
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-slate-50 px-3 py-1 rounded-full border border-slate-100">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                       {pd.unit_type || 'ຊິ້ນ'}
                    </span>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                     <button className="p-2 bg-slate-50 rounded-xl text-slate-400 hover:text-sky-600 hover:bg-sky-50 transition-all">
                       <Edit3 size={16} />
                     </button>
                     <button onClick={() => handleDelete(pd.id, pd.name)} className="p-2 bg-slate-50 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all">
                       <Trash2 size={16} />
                     </button>
                  </div>
                </div>

                {/* Content */}
                <div className="space-y-1 mb-6">
                  <h3 className="font-black text-slate-800 text-lg leading-tight uppercase tracking-tighter truncate">{pd.name}</h3>
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <ScanBarcode size={12} />
                    <span className="text-[10px] font-mono font-bold">{pd.barcode || 'NO-BARCODE'}</span>
                  </div>
                </div>

                {/* Bottom Stats */}
                <div className="flex items-end justify-between pt-4 border-t border-slate-50">
                  <div className="space-y-1">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">ລາຄາຮັບສັ່ງ</p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black text-slate-900 tracking-tighter">{pd.sale_price?.toLocaleString()}</span>
                      <span className="text-xs font-bold text-sky-500">฿</span>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">ຄົງເຫຼືອ</p>
                    <div className={`px-4 py-1.5 rounded-2xl font-black text-sm ${pd.quantity > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                      {pd.quantity || 0}
                    </div>
                  </div>
                </div>

                {/* Hover Line Effect */}
                <div className="absolute bottom-0 left-0 w-full h-1.5 bg-sky-500 scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-32 bg-white rounded-[40px] border border-slate-100 shadow-sm">
            <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center text-slate-200 mb-6">
              <Package size={48} />
            </div>
            <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-tighter">No Products Found</h3>
            <p className="text-slate-400 mt-1 font-medium text-sm">ບໍ່ພົບລາຍການທີ່ທ່ານຄົ້ນຫາໃນຂະນະນີ້</p>
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm("")}
                className="mt-8 bg-slate-900 text-white px-8 py-3 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl active:scale-95 transition-all"
              >
                Reset Search
              </button>
            )}
          </div>
        )}
      </main>

      {/* Floating Add Button for Mobile */}
      <button className="md:hidden fixed bottom-8 right-8 w-16 h-16 bg-sky-600 text-white rounded-3xl shadow-2xl shadow-sky-200 flex items-center justify-center z-40 active:scale-90 transition-all border-4 border-white">
        <Plus size={32} />
      </button>
    </div>
  );
}