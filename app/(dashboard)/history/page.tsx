"use client";
import { useEffect, useState } from 'react';
import { supabase } from "../../../lib/supabase";
import { 
  Search, Calendar, ArrowLeft,
  Wallet, Clock, User, ArrowUpRight,
  Loader2, TrendingUp, AlertCircle, CheckCircle2,
  ChevronDown, CalendarDays
} from 'lucide-react';
import Link from 'next/link';

export default function HistoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getHistory() {
      setLoading(true);
      const { data } = await supabase.from('order_summary_view').select('*').order('order_date', { ascending: false });
      if (data) setItems(data);
      setLoading(false);
    }
    getHistory();
  }, []);

  const filteredItems = items.filter(item => {
    const matchesSearch = item.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) || item.order_id.toString().includes(searchTerm);
    const itemMonth = new Date(item.order_date).getMonth() + 1;
    return matchesSearch && (selectedMonth === "all" || itemMonth.toString() === selectedMonth);
  });

  // ຄິດໄລ່ສະຫຼຸບລວມຂອງລາຍການທີ່ Filter ແລ້ວ
  const totalProfit = filteredItems.reduce((acc, item) => acc + (Number(item.total_net_profit_thb) || 0), 0);
  const totalPending = filteredItems.reduce((acc, item) => {
    const p = (Number(item.total_to_pay_thb) || 0) - (Number(item.paid_amount_thb) || 0);
    return acc + (p > 0 ? p : 0);
  }, 0);

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC]">
      <Loader2 className="animate-spin text-sky-500 mb-4" size={40}/>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ກຳລັງດຶງຂໍ້ມູນປະຫວັດ...</p>
    </div>
  );

  return (
    <main className="p-4 max-w-3xl mx-auto pb-20 bg-[#F8FAFC] min-h-screen font-sans">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 text-slate-400 hover:text-sky-500 transition-all">
          <ArrowLeft size={20}/>
        </Link>
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight italic uppercase">Order <span className="text-sky-600">History</span></h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-1">ຕິດຕາມປະຫວັດການອອກບິນ</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-slate-900 p-5 rounded-[30px] shadow-xl shadow-slate-200 border border-slate-800">
           <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1">
             <TrendingUp size={12} className="text-emerald-400"/> Profit
           </p>
           <p className="text-2xl font-black text-white tracking-tighter italic">
             {totalProfit.toLocaleString()} <span className="text-xs text-slate-500">฿</span>
           </p>
        </div>
        <div className="bg-white p-5 rounded-[30px] shadow-sm border border-slate-100">
           <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-1">
             <AlertCircle size={12} className="text-orange-400"/> Pending
           </p>
           <p className="text-2xl font-black text-orange-500 tracking-tighter italic">
             {totalPending.toLocaleString()} <span className="text-xs text-slate-300">฿</span>
           </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
        <div className="sm:col-span-2 relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-sky-500 transition-colors" size={18} />
          <input 
            type="text" 
            placeholder="ຄົ້ນຫາຊື່ລູກຄ້າ..." 
            className="w-full pl-12 pr-4 py-4 bg-white rounded-[20px] border border-slate-100 shadow-sm outline-none focus:ring-4 focus:ring-sky-500/5 font-bold text-slate-700 transition-all placeholder:text-slate-300" 
            onChange={e => setSearchTerm(e.target.value)} 
          />
        </div>
        <div className="relative">
          <select 
            className="w-full px-6 py-4 bg-white rounded-[20px] border border-slate-100 shadow-sm outline-none font-bold text-slate-600 appearance-none cursor-pointer" 
            onChange={e => setSelectedMonth(e.target.value)}
          >
            <option value="all">ທຸກເດືອນ</option>
            {Array.from({length: 12}).map((_, i) => <option key={i+1} value={i+1}>ເດືອນ {i+1}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
        </div>
      </div>

      {/* List */}
      <div className="space-y-4">
        {filteredItems.length > 0 ? (
          filteredItems.map((item) => {
            const pending = (Number(item.total_to_pay_thb) || 0) - (Number(item.paid_amount_thb) || 0);
            const isSettled = pending <= 0;
            const orderDate = new Date(item.order_date);

            return (
              <div key={item.order_id} className="group bg-white p-6 rounded-[35px] border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-sky-100/50 transition-all relative overflow-hidden">
                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${isSettled ? 'bg-emerald-500' : 'bg-orange-500'}`}></div>
                
                <div className="flex items-start justify-between mb-4">
                  <div className="flex gap-4">
                    <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 group-hover:bg-sky-500 group-hover:text-white transition-all">
                      <User size={20}/>
                    </div>
                    <div>
                      <h4 className="font-black text-slate-800 text-lg leading-none uppercase tracking-tight">{item.customer_name || "ລູກຄ້າທົ່ວໄປ"}</h4>
                      <p className="text-[10px] text-slate-400 font-bold mt-2 flex items-center gap-2">
                        <CalendarDays size={10}/> {orderDate.toLocaleDateString('lo-LA')} 
                        <span className="opacity-20">|</span>
                        <Clock size={10}/> {orderDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-[0.1em] flex items-center gap-1.5 ${isSettled ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                    {isSettled ? <CheckCircle2 size={10}/> : <AlertCircle size={10}/>}
                    {isSettled ? 'PAID' : 'PENDING'}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 py-4 border-y border-slate-50">
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase italic mb-1 tracking-widest">Items</p>
                    <p className="text-lg font-black text-slate-700 leading-none">{item.total_items}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[9px] font-black text-slate-400 uppercase italic mb-1 tracking-widest">Fee</p>
                    <p className="text-lg font-black text-sky-600 leading-none">{Number(item.transfer_fee_thb).toLocaleString()} ฿</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] font-black text-slate-400 uppercase italic mb-1 tracking-widest">Profit</p>
                    <p className={`text-xl font-black leading-none ${Number(item.total_net_profit_thb) >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {Number(item.total_net_profit_thb).toLocaleString()} <span className="text-[10px]">฿</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                    <Wallet size={12} className="text-slate-300"/> 
                    Received: <span className="text-slate-800 font-black">{Number(item.paid_amount_thb).toLocaleString()} ฿</span>
                  </div>
                  {!isSettled && (
                    <div className="bg-orange-500 text-white px-3 py-1 rounded-xl text-[10px] font-black shadow-lg shadow-orange-100 animate-pulse">
                      DUE: {pending.toLocaleString()} ฿
                    </div>
                  )}
                </div>

                {/* Arrow Decor */}
                <div className="absolute top-4 right-4 text-slate-50 group-hover:text-sky-100 transition-colors -z-10">
                   <ArrowUpRight size={80} />
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-20 bg-white rounded-[40px] border-2 border-dashed border-slate-100">
             <Calendar size={40} className="mx-auto text-slate-200 mb-4" />
             <p className="text-slate-400 font-black uppercase text-xs tracking-widest">ບໍ່ມີຂໍ້ມູນໃນຊ່ວງເວລານີ້</p>
          </div>
        )}
      </div>

      <p className="text-center text-[10px] text-slate-300 font-bold uppercase tracking-[0.4em] py-10 italic">
        --- End of Transaction Records ---
      </p>
    </main>
  );
}