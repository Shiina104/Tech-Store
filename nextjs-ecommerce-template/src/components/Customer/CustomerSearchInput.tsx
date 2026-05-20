import { CustomerSearchInputProps } from "@/types/customer.search";
import React, { useState, useEffect, useRef } from "react";
import { searchCustomers, Customer } from "@/services/user.api";

export default function CustomerSearchInput({ onSelect, initialName = "" }: CustomerSearchInputProps) {
  const [q, setQ] = useState(initialName);
  const [results, setResults] = useState<Customer[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleChange = (val: string) => {
    setQ(val);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (val.trim().length < 2) { setResults([]); setOpen(false); return; }
    timerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await searchCustomers(val.trim());
        setResults(data);
        setOpen(true);
      } finally {
        setSearching(false);
      }
    }, 350);
  };

  const displayName = (c: Customer) => {
    const full = `${c.first_name} ${c.last_name}`.trim();
    return full || c.username;
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Tìm theo tên, SĐT, username..."
          value={q}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          className="flex-1 border border-gray-3 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue"
        />
        {searching && <span className="self-center text-xs text-dark-5">Đang tìm...</span>}
      </div>
      {open && results.length > 0 && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-gray-3 rounded-xl shadow-lg max-h-52 overflow-y-auto">
          {results.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => { onSelect(c); setQ(displayName(c)); setOpen(false); }}
              className="w-full text-left px-3 py-2.5 hover:bg-gray-1 text-sm border-b border-gray-2 last:border-0"
            >
              <span className="font-medium text-dark">#{c.id} — {displayName(c)}</span>
              {c.phone && <span className="text-dark-5 ml-2 text-xs">{c.phone}</span>}
              <span className="text-dark-5 ml-2 text-xs">@{c.username}</span>
            </button>
          ))}
        </div>
      )}
      {open && results.length === 0 && !searching && q.length >= 2 && (
        <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border border-gray-3 rounded-xl shadow-lg px-3 py-2.5 text-sm text-dark-5">
          Không tìm thấy khách hàng
        </div>
      )}
    </div>
  );
};