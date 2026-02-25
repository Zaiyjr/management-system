"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import {
  Plus, Clock, ArrowRight, User, Wallet,
  ArrowUpRight, CheckCircle2, AlertCircle, LogOut,
  ScanBarcode, PackageSearch, LayoutDashboard,
  TrendingUp, Users, ChevronRight,
  
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";
import Link from "next/link";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const [reports, setReports] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"day" | "week" | "month" | "year">("day");
  const router = useRouter();

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (user) fetchData();
  }, [filterType, user]);

  async function checkUser() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push("/login");
    } else {
      setUser(session.user);
      setRole(session.user.user_metadata?.role || "staff");
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      window.location.href = "/login";
    }
  }

  async function fetchData() {
    setLoading(true);
    const { data, error } = await supabase
      .from("order_summary_view")
      .select("*")
      .order("order_date", { ascending: true });

    if (data) {
      setReports([...data].reverse());
      const grouped = data.reduce((acc: any, curr: any) => {
        const dateObj = new Date(curr.order_date);
        let label = "";
        if (filterType === "day") label = dateObj.toLocaleDateString("lo-LA", { day: "2-digit", month: "short" });
        else if (filterType === "week") {
          const first = dateObj.getDate() - dateObj.getDay() + (dateObj.getDay() === 0 ? -6 : 1);
          label = "W-" + new Date(dateObj.setDate(first)).toLocaleDateString("lo-LA", { day: "2-digit", month: "short" });
        }
        else if (filterType === "month") label = dateObj.toLocaleDateString("lo-LA", { month: "short", year: "2-digit" });
        else label = dateObj.getFullYear().toString();

        if (!acc[label]) acc[label] = { name: label, profit: 0 };
        acc[label].profit += Number(curr.total_net_profit_thb || 0);
        return acc;
      }, {});
      setChartData(Object.values(grouped));
    }
    setLoading(false);
  }

  const handleUpdateToPaid = async (orderId: string, totalAmount: number, customerName: string) => {
    const confirm = await Swal.fire({
      title: 'ຢືນຢັນການຈ່າຍ?',
      text: `ລູກຄ້າ "${customerName}" ຈ່າຍເງິນຄົບແລ້ວແມ່ນບໍ່?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ຈ່າຍຄົບແລ້ວ',
      cancelButtonText: 'ຍົກເລີກ',
      confirmButtonColor: '#10b981',
    });

    if (confirm.isConfirmed) {
      try {
        const { error } = await supabase.from('orders').update({ paid_amount_thb: totalAmount }).eq('id', orderId);
        if (error) throw error;
        Swal.fire({ title: 'ສຳເລັດ!', icon: 'success', timer: 1000, showConfirmButton: false });
        fetchData();
      } catch (err: any) {
        Swal.fire('ຜິດພາດ!', err.message, 'error');
      }
    }
  };

  const totalRevenue = reports.reduce((acc, curr) => acc + (Number(curr.total_selling_thb) || 0), 0);
  const totalProfit = reports.reduce((acc, curr) => acc + (Number(curr.total_net_profit_thb) || 0), 0);
  const totalPaid = reports.reduce((acc, curr) => acc + (Number(curr.paid_amount_thb) || 0), 0);
  const totalToPay = reports.reduce((acc, curr) => acc + (Number(curr.total_to_pay_thb) || 0), 0);
  const totalPending = totalToPay - totalPaid;

  if (loading) return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center">
      <div className="w-16 h-16 border-4 border-sky-100 border-t-sky-600 rounded-full animate-spin"></div>
      <p className="mt-4 font-black text-slate-400 uppercase tracking-widest text-[10px]">Loading Dashboard...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 font-sans text-slate-900">
      {/* Navbar */}
      <nav className="px-6 py-4 flex justify-between items-center bg-white/80 border-b border-slate-100 sticky top-0 z-50 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-sky-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-sky-100">
            <LayoutDashboard size={22} />
          </div>
          <div>
            <h1 className="text-sm font-black text-slate-800 uppercase tracking-tighter leading-none">Thai-Lao</h1>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Logistics System</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-col text-right mr-2">
            <span className="text-xs font-black text-slate-700 leading-none">{user?.user_metadata?.full_name || 'Staff'}</span>
            <span className="text-[9px] font-bold text-sky-500 uppercase tracking-widest">{role}</span>
          </div>
          <button onClick={handleLogout} className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
            <LogOut size={20} />
          </button>
        </div>
      </nav>

      <main className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
        
        {/* Welcome Section */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-black text-slate-800 tracking-tight">ສະບາຍດີ, {user?.user_metadata?.full_name?.split(' ')[0] || 'User'} 👋</h2>
            <p className="text-slate-400 font-medium">ນີ້ຄືພາບລວມຂອງລະບົບໃນມື້ນີ້</p>
          </div>
          <div className="flex gap-2">
             <Link href="/pos" className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 hover:bg-sky-600 transition-all shadow-xl shadow-slate-200 active:scale-95">
               <ScanBarcode size={20} /> POS System
             </Link>
          </div>
        </section>

        {/* Admin Only: Analytics Chart */}
        {role === 'admin' && (
          <section className="bg-white p-6 md:p-8 rounded-[40px] border border-slate-100 shadow-sm relative overflow-hidden">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
              <div>
                <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 bg-sky-500 rounded-full animate-pulse"></div>
                    <p className="text-slate-400 text-[11px] font-black uppercase tracking-widest">ສັງລວມກຳໄລ</p>
                </div>
                <h3 className="text-4xl font-black text-slate-800 tracking-tighter">
                  {totalProfit.toLocaleString()} <span className="text-xl text-slate-300 font-medium italic">฿</span>
                </h3>
              </div>
              
              <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200 w-full md:w-auto">
                {(["day", "week", "month", "year"] as const).map((type) => (
                  <button key={type} onClick={() => setFilterType(type)} className={`flex-1 md:flex-none px-6 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${filterType === type ? "bg-white text-sky-600 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}>
                    {type === "day" ? "Day" : type === "week" ? "Week" : type === "month" ? "Month" : "Year"}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', padding: '12px', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="profit" stroke="#0ea5e9" strokeWidth={4} fill="url(#colorProfit)" dot={{ r: 4, fill: '#0ea5e9', strokeWidth: 2, stroke: '#fff' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {[
            { label: "ຍອດຂາຍລວມ", val: totalRevenue, icon: <TrendingUp size={20} />, bg: "bg-blue-500", text: "text-blue-500" },
            { label: "ໜີ້ຄ້າງຈ່າຍ", val: totalPending, icon: <AlertCircle size={20} />, bg: "bg-rose-500", text: "text-rose-500" },
            { label: "ຮັບເງິນແລ້ວ", val: totalPaid, icon: <CheckCircle2 size={20} />, bg: "bg-emerald-500", text: "text-emerald-500" },
            { label: "ຕົ້ນທຶນລວມ", val: totalToPay, icon: <Wallet size={20} />, bg: "bg-amber-500", text: "text-amber-500" },
          ].map((stat, i) => (
            <div key={i} className="bg-white p-6 rounded-[35px] border border-slate-100 shadow-sm group hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className={`w-12 h-12 rounded-2xl ${stat.bg} flex items-center justify-center text-white mb-4 shadow-lg shadow-inherit/20`}>{stat.icon}</div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
              <p className="text-xl md:text-2xl font-black text-slate-800 tracking-tighter">{stat.val.toLocaleString()} ฿</p>
            </div>
          ))}
        </div>

        {/* Transaction & Menu */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Recent Orders */}
            <div className="lg:col-span-8 space-y-6">
                <div className="flex justify-between items-center">
                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                        <Clock className="text-sky-500" size={24} /> ກິດຈະກຳຫຼ້າສຸດ
                    </h3>
                    <Link href="/history" className="text-xs font-bold text-sky-600 hover:underline">ເບິ່ງທັງໝົດ</Link>
                </div>

                <div className="space-y-3">
                    {reports.slice(0, 5).map((item) => {
                        const pending = (Number(item.total_to_pay_thb) || 0) - (Number(item.paid_amount_thb) || 0);
                        const isSettled = pending <= 0;
                        return (
                            <div key={item.order_id} className="bg-white p-5 rounded-[30px] border border-slate-100 flex items-center gap-4 hover:border-sky-200 transition-all shadow-sm">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isSettled ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                                    <User size={22} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-slate-800 text-sm truncate uppercase tracking-tight">{item.customer_name || "ລູກຄ້າທົ່ວໄປ"}</h4>
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-lg inline-block mt-1 ${isSettled ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                                        {isSettled ? 'PAID' : `DUE: ${pending.toLocaleString()} ฿`}
                                    </span>
                                </div>
                                <div className="text-right flex flex-col items-end gap-1">
                                    <p className="font-black text-slate-800">{Number(item.total_net_profit_thb).toLocaleString()} ฿</p>
                                    {!isSettled && (
                                        <button onClick={() => handleUpdateToPaid(item.order_id, Number(item.total_to_pay_thb), item.customer_name)} className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full hover:bg-emerald-600 hover:text-white transition-all border border-emerald-100 uppercase tracking-tighter">
                                            Mark Paid
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Side Menu */}
            <div className="lg:col-span-4 space-y-6">
                <h3 className="text-xl font-black text-slate-800 px-2">ເມນູຈັດການ</h3>
                <div className="grid grid-cols-1 gap-4">
                    {role === 'admin' && (
                      <Link href="/products" className="flex items-center gap-4 p-6 bg-white rounded-[32px] border border-slate-100 hover:border-sky-500 transition-all group shadow-sm">
                        <div className="w-12 h-12 rounded-2xl bg-sky-50 flex items-center justify-center text-sky-600 group-hover:scale-110 transition-all">
                            <PackageSearch size={24} />
                        </div>
                        <div className="flex-1">
                            <h4 className="font-black text-slate-800 text-sm uppercase">ເຄື່ອງທັງຫມົດທີ່ລູກຄ້າສັ່ງ</h4>

                        </div>
                        <ChevronRight size={18} className="text-slate-300" />
                      </Link>
                    )}

                    <Link href="/pos" className="flex items-center gap-4 p-6 bg-emerald-600 rounded-[32px] hover:bg-emerald-700 transition-all group shadow-xl shadow-emerald-100">
                        <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-white group-hover:scale-110 transition-all">
                            <ScanBarcode size={24} />
                        </div>
                        <div className="flex-1 text-white">
                            <h4 className="font-black text-sm uppercase italic">ຄິດໄລ່ເງິນ</h4>
                        </div>
                        <ChevronRight size={18} className="text-white/40" />
                    </Link>

                    {role === 'admin' && (
                      <Link href="/reports" className="flex items-center gap-4 p-6 bg-white rounded-[32px] border border-slate-100 hover:border-indigo-500 transition-all group shadow-sm">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-all">
                            <Users size={24} />
                        </div>
                        <div className="flex-1">
                            <h4 className="font-black text-slate-800 text-sm uppercase">ລາຍງານ</h4>

                        </div>
                        <ChevronRight size={18} className="text-slate-300" />
                      </Link>
                    )}
                </div>
            </div>
        </div>
      </main>

      {/* Floating Plus Button */}
      <Link href="/pos" className="fixed bottom-8 right-8 w-16 h-16 bg-slate-900 text-white rounded-[24px] flex items-center justify-center shadow-2xl hover:bg-sky-600 hover:scale-110 active:scale-95 transition-all z-40 border-4 border-white">
        <Plus size={32} />
      </Link>
    </div>
  );
}