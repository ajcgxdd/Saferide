"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Plus, Trash2, UserPlus, Users } from "lucide-react";
import type { ContactDTO } from "@/lib/types";
import { initials } from "@/lib/format";

/* ---------------------------------------------------------------------------
 * ContactsPanel — saved trusted circle (max 3).
 * ------------------------------------------------------------------------- */

const HUES = ["#7c6cff", "#ff7ad9", "#36dba7"];

interface Props {
  contacts: ContactDTO[];
  onAdd: (c: { name: string; relation: string; phone: string }) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

export function ContactsPanel({ contacts, onAdd, onRemove }: Props) {
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", relation: "", phone: "" });

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users size={14} className="text-mint" />
          <h3 className="font-display text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">
            Trusted circle
          </h3>
        </div>
        <span className="font-mono text-[9px] tracking-wider text-faint">
          {contacts.length}/3
        </span>
      </div>

      <div className="mt-4 space-y-2.5">
        {contacts.map((c, i) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="group flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold"
              style={{
                background: `${HUES[i % 3]}26`,
                color: HUES[i % 3],
                border: `1px solid ${HUES[i % 3]}44`,
              }}
            >
              {initials(c.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-ink">
                {c.name}
              </p>
              <p className="truncate font-mono text-[10px] text-faint">
                {c.relation} · {c.phone}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRemove(c.id)}
              className="cursor-pointer rounded-lg p-1.5 text-faint opacity-0 transition-all group-hover:opacity-100 hover:bg-rose/15 hover:text-rose"
              aria-label={`Remove ${c.name}`}
            >
              <Trash2 size={13} />
            </button>
          </motion.div>
        ))}

        {contacts.length === 0 && (
          <p className="rounded-xl border border-dashed border-white/12 px-3 py-4 text-center text-[12px] text-faint">
            No contacts yet — add up to 3 people to alert on SOS.
          </p>
        )}
      </div>

      {adding ? (
        <form
          className="mt-3 space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!form.name.trim() || !form.phone.trim()) return;
            setBusy(true);
            try {
              await onAdd({
                name: form.name,
                relation: form.relation || "Contact",
                phone: form.phone,
              });
              setForm({ name: "", relation: "", phone: "" });
              setAdding(false);
            } finally {
              setBusy(false);
            }
          }}
        >
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Full name"
            className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[12.5px] placeholder:text-faint focus:border-mint/50 focus:outline-none"
          />
          <div className="flex gap-2">
            <input
              value={form.relation}
              onChange={(e) => setForm((f) => ({ ...f, relation: e.target.value }))}
              placeholder="Relation"
              className="w-2/5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[12.5px] placeholder:text-faint focus:border-mint/50 focus:outline-none"
            />
            <input
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="+91 …"
              className="flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[12.5px] placeholder:text-faint focus:border-mint/50 focus:outline-none"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-mint/90 py-2 text-[12px] font-bold text-emerald-950 transition-transform hover:scale-[1.01] disabled:opacity-60"
            >
              {busy && <Loader2 size={12} className="animate-spin" />}
              Save contact
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="cursor-pointer rounded-lg border border-white/10 px-4 py-2 text-[12px] font-semibold text-mute hover:bg-white/6"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        contacts.length < 3 && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 py-2.5 text-[12px] font-semibold text-mute transition-colors hover:border-mint/40 hover:text-mint"
          >
            <Plus size={13} /> Add trusted contact
          </button>
        )
      )}

      <p className="mt-3 flex items-center gap-1.5 text-[10.5px] leading-relaxed text-faint">
        <UserPlus size={11} className="shrink-0" />
        Saved for reference. Contact these people directly if you need help.
      </p>
    </div>
  );
}
