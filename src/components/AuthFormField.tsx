import { type ReactNode } from 'react';

interface AuthFormFieldProps {
  label: string;
  icon: ReactNode;
  type: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  required?: boolean;
}

export function AuthFormField({ label, icon, type, value, onChange, placeholder, required }: AuthFormFieldProps) {
  return (
    <div>
      <label className="block text-[10px] font-black text-neutral-500 uppercase tracking-widest mb-2 ml-4">
        {label}
      </label>
      <div className="relative group">
        <div className="absolute left-5 top-1/2 -translate-y-1/2 text-neutral-500 group-focus-within:text-primary transition-colors z-10">
          {icon}
        </div>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full pl-14 pr-6 py-4 bg-white/5 border border-white/5 group-focus-within:border-primary/50 group-focus-within:ring-4 group-focus-within:ring-primary/10 rounded-2xl focus:outline-none transition-all text-white font-bold"
          placeholder={placeholder}
          required={required}
        />
      </div>
    </div>
  );
}
