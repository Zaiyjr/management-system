"use client";
import { useState } from "react";
import { supabase } from "../../../lib/supabase";
import { useRouter } from "next/navigation";
import { LogIn, UserPlus, Loader2, Lock, Mail, User, ShieldCheck, Fingerprint } from "lucide-react";
import Swal from "sweetalert2";

export default function AuthPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const router = useRouter();

  // 🛠️ ປ່ຽນ Email ບ່ອນນີ້ໃຫ້ເປັນ Email ທີ່ເຈົ້າຕ້ອງການໃຊ້ເປັນ Admin
  const ADMIN_EMAIL = "admin123@gmail.com"; 

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isRegister) {
        if (password !== confirmPassword) {
          throw new Error("ລະຫັດຜ່ານບໍ່ກົງກັນ!");
        }

        // ກວດສອບອັດຕະໂນມັດ: ຖ້າ Email ຕົງກັບທີ່ຕັ້ງໄວ້ ໃຫ້ເປັນ admin, ຖ້າບໍ່ແມ່ນໃຫ້ເປັນ staff
        const assignedRole = email.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? "admin" : "staff";

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { 
            data: { 
              full_name: fullName,
              role: assignedRole 
            } 
          },
        });

        if (error) throw error;

        // ຖ້າ Supabase ຕັ້ງຄ່າໃຫ້ Confirm Email, ມັນຈະຍັງບໍ່ມີ session
        if (data.session) {
          Swal.fire({ 
            icon: 'success', 
            title: 'ລົງທະບຽນສຳເລັດ!', 
            text: `ສິດທິຂອງທ່ານຄື: ${assignedRole.toUpperCase()}`,
            timer: 2000, 
            showConfirmButton: false 
          }).then(() => {
             window.location.href = "/";
          });
        } else {
          Swal.fire("ກວດສອບ Email", "ລະບົບໄດ້ສົ່ງລິ້ງຢືນຢັນໄປທີ່ Email ຂອງເຈົ້າແລ້ວ", "info");
        }

      } else {
        // 🔐 ການເຂົ້າສູ່ລະບົບ (Login)
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        
        if (error) throw error;

        if (data.session) {
          const userRole = data.user?.user_metadata?.role || "staff";
          
          Swal.fire({
            icon: 'success',
            title: 'ເຂົ້າສູ່ລະບົບສຳເລັດ',
            text: `ຍິນດີຕ້ອນຮັບ, ທ່ານຢູ່ໃນສິດ: ${userRole.toUpperCase()}`,
            timer: 1500,
            showConfirmButton: false
          }).then(() => {
            // ບັງຄັບ Refresh ໄປໜ້າທຳອິດ
            window.location.href = "/";
          });
        }
      }
    } catch (error: any) {
      let msg = error.message;
      if (msg === "Invalid login credentials") msg = "ອີເມລ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ";
      if (msg.includes("Database error")) msg = "ເກີດຂໍ້ຜິດພາດກັບຖານຂໍ້ມູນ (ກະລຸນາລອງໃໝ່)";
      Swal.fire("ຜິດພາດ!", msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-white rounded-[45px] shadow-[0_20px_70px_-10px_rgba(0,0,0,0.1)] p-10 border border-slate-50 relative overflow-hidden">
        
        {/* Decorative Background */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-sky-50 rounded-full blur-3xl opacity-50"></div>
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-blue-50 rounded-full blur-3xl opacity-50"></div>

        <div className="text-center mb-10 relative z-10">
          <div className="w-24 h-24 bg-gradient-to-br from-sky-400 to-blue-600 rounded-[35px] mx-auto flex items-center justify-center text-white shadow-xl shadow-sky-100 mb-6 transition-transform hover:scale-105 duration-500">
            {isRegister ? <Fingerprint size={48} /> : <LogIn size={48} />}
          </div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tighter uppercase italic">
            {isRegister ? "Register" : "Sign In"}
          </h1>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-2">
            Thai-Lao Inventory Management
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4 relative z-10">
          {isRegister && (
            <div className="group">
              <div className="relative transition-all duration-300">
                <User className="absolute left-5 top-5 text-slate-300 group-focus-within:text-sky-500 transition-colors" size={20} />
                <input
                  type="text"
                  placeholder="ຊື່ ແລະ ນາມສະກຸນ"
                  className="w-full bg-slate-50 p-5 pl-14 rounded-[22px] border-2 border-transparent focus:border-sky-100 focus:bg-white outline-none font-bold transition-all text-slate-700 placeholder:text-slate-300"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="group">
            <div className="relative">
              <Mail className="absolute left-5 top-5 text-slate-300 group-focus-within:text-sky-500 transition-colors" size={20} />
              <input
                type="email"
                placeholder="ອີເມລ (Email)"
                className="w-full bg-slate-50 p-5 pl-14 rounded-[22px] border-2 border-transparent focus:border-sky-100 focus:bg-white outline-none font-bold transition-all text-slate-700 placeholder:text-slate-300"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="group">
            <div className="relative">
              <Lock className="absolute left-5 top-5 text-slate-300 group-focus-within:text-sky-500 transition-colors" size={20} />
              <input
                type="password"
                placeholder="ລະຫັດຜ່ານ"
                className="w-full bg-slate-50 p-5 pl-14 rounded-[22px] border-2 border-transparent focus:border-sky-100 focus:bg-white outline-none font-bold transition-all text-slate-700 placeholder:text-slate-300"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
          </div>

          {isRegister && (
            <div className="group animate-in fade-in slide-in-from-top-2 duration-500">
              <div className="relative">
                <ShieldCheck className="absolute left-5 top-5 text-slate-300 group-focus-within:text-sky-500 transition-colors" size={20} />
                <input
                  type="password"
                  placeholder="ຢືນຢັນລະຫັດຜ່ານ"
                  className="w-full bg-slate-50 p-5 pl-14 rounded-[22px] border-2 border-transparent focus:border-sky-100 focus:bg-white outline-none font-bold transition-all text-slate-700 placeholder:text-slate-300"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <button
            disabled={loading}
            className="w-full bg-slate-900 text-white p-5 rounded-[22px] font-black shadow-2xl shadow-slate-200 hover:bg-sky-600 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50 mt-6"
          >
            {loading ? <Loader2 className="animate-spin" /> : (isRegister ? "ສ້າງບັນຊີໃໝ່" : "ເຂົ້າສູ່ລະບົບ")}
          </button>
        </form>

        <div className="mt-10 pt-8 border-t border-slate-50 text-center relative z-10">
          <p className="text-sm font-bold text-slate-400">
            {isRegister ? "ມີບັນຊີແລ້ວແມ່ນບໍ່?" : "ຍັງບໍ່ມີບັນຊີແມ່ນບໍ່?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setFullName("");
                setConfirmPassword("");
              }}
              className="text-sky-500 hover:text-sky-600 font-black transition-colors ml-1 underline underline-offset-4"
            >
              {isRegister ? "Sign In" : "Register Now"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}