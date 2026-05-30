import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Heart, Mail, Lock, User, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  registerPlannerAccount,
  signIn,
} from "@/lib/storage";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password || (!isLogin && (!firstName || !lastName))) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      const account = isLogin
        ? signIn({ email, password })
        : registerPlannerAccount({ email, password, firstName, lastName });

      if (account.role === "admin") {
        toast.success("Welcome to Admin Dashboard");
        navigate("/admin-dashboard");
        return;
      }

      toast.success(isLogin ? "Welcome back!" : "Account created. Let's set up the wedding.");
      navigate(isLogin ? "/dashboard" : "/onboarding");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Authentication failed");
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1519741497674-611481863552?w=1920&q=80')",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-sage/80 via-sage-dark/60 to-sage/70 backdrop-blur-sm" />

      <motion.div
        animate={{ y: [-10, 10, -10] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-20 left-20 w-20 h-20 rounded-full bg-blush/30 blur-2xl"
      />
      <motion.div
        animate={{ y: [10, -10, 10] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-20 right-20 w-32 h-32 rounded-full bg-lavender/30 blur-2xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        <div className="glass-card p-8 md:p-10">
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: "spring" }}
              className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-sage/20 mb-4"
            >
              <Heart className="w-8 h-8 text-sage-dark" />
            </motion.div>
            <h1 className="text-3xl font-display font-bold text-sage-dark">
              EverAfter
            </h1>
            <p className="text-muted-foreground mt-2 font-body">
              Plan the wedding with your partner or planner
            </p>
          </div>

          <div className="flex bg-sage-light/50 rounded-xl p-1 mb-6">
            <button
              type="button"
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${
                isLogin
                  ? "bg-white text-sage-dark shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${
                !isLogin
                  ? "bg-white text-sage-dark shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  key="name"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="firstName" className="text-foreground/80 text-sm">
                        First Name
                      </Label>
                      <div className="relative mt-1.5">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="firstName"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="First name"
                          className="pl-10 bg-white/50 border-sage-light focus:border-sage"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="lastName" className="text-foreground/80 text-sm">
                        Last Name
                      </Label>
                      <div className="relative mt-1.5">
                        <Input
                          id="lastName"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Last name"
                          className="bg-white/50 border-sage-light focus:border-sage"
                        />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <Label htmlFor="email" className="text-foreground/80 text-sm">
                Email
              </Label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hello@example.com"
                  className="pl-10 bg-white/50 border-sage-light focus:border-sage"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="password" className="text-foreground/80 text-sm">
                Password
              </Label>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="pl-10 bg-white/50 border-sage-light focus:border-sage"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-sage hover:bg-sage-dark text-primary-foreground h-12 text-base font-medium rounded-xl shadow-md hover:shadow-lg transition-all"
            >
              {isLogin ? "Sign In" : "Create Couple / Planner Account"}
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </form>

          {isLogin && (
            <div className="mt-5 rounded-xl border border-sage-light bg-white/45 p-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-2 font-semibold text-sage-dark">
                <ShieldCheck className="h-4 w-4" />
                Admin demo account
              </div>
              <p className="mt-2">
                {ADMIN_EMAIL} / {ADMIN_PASSWORD}
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default Auth;
