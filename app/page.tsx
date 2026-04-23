'use client';

import { useEffect, useState } from 'react';
import { supabase, DEVICE_ID, DeviceRow } from '../lib/supabase';

const MOOD_ART: Record<string, string> = {
  HAPPY: '(^‿^)', SLEEPY: '(-‿-)zZ', THIRSTY: '(@_@)',
  SCARED: '(O_O)!',   ANGRY:  '(>_<#)',         LONELY: '(•̊_•̊)',
  FULL:   '(^◡^)', UNCOMFORTABLE: '(>_<)',  UNKNOWN: '(?_?)',
};

export default function Home() {
  const [d, setD] = useState<DeviceRow | null>(null);
  const [angle, setAngle] = useState(0);
  const [status, setStatus] = useState('');

  useEffect(() => {
    supabase.from('devices').select('*').eq('id', DEVICE_ID).single()
      .then(({ data }) => { if (data) { setD(data as DeviceRow); setAngle(data.angle ?? 0); } });

    const ch = supabase.channel('dev')
      .on('postgres_changes',
          { event: '*', schema: 'public', table: 'devices', filter: `id=eq.${DEVICE_ID}` },
          (p) => setD(p.new as DeviceRow))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  async function queueAngle(v: number) {
    setAngle(v);
    await supabase.from('commands').insert({ device_id: DEVICE_ID, kind: 'angle', angle: v });
    setStatus(`queued angle ${v}`);
  }
  async function water() {
    await supabase.from('commands').insert({ device_id: DEVICE_ID, kind: 'water' });
    setStatus('queued water');
  }

  const stale = d ? (Date.now() - new Date(d.updated_at).getTime()) > 15000 : true;
  const mood = d?.mood ?? 'UNKNOWN';

  return (
    <main style={{ maxWidth: 520, margin: '0 auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h1 style={{ margin: 0 }}>Plantchi</h1>

      <section style={card}>
        <div style={{ fontSize: 64, textAlign: 'center' }}>{MOOD_ART[mood] ?? MOOD_ART.UNKNOWN}</div>
        <div style={{ textAlign: 'center', fontWeight: 700, letterSpacing: 2 }}>{mood}</div>
        <div style={{ textAlign: 'center', fontSize: 12, color: stale ? '#f87171' : '#94a3b8' }}>
          {stale ? 'stale — device offline?' : `updated ${new Date(d!.updated_at).toLocaleTimeString()}`}
        </div>
      </section>

      <section style={{ ...card, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Stat label="Temp"     v={d?.temp != null ? `${d.temp.toFixed(1)}°C` : '--'} />
        <Stat label="Humidity" v={d?.humid != null ? `${d.humid.toFixed(0)}%` : '--'} />
        <Stat label="Soil"     v={d ? `${d.soil}%` : '--'} />
        <Stat label="Light"    v={d?.light ? 'ON' : 'OFF'} />
        <Stat label="Distance" v={d ? `${d.dist} cm` : '--'} />
        <Stat label="Pump"     v={d?.pump ? 'ON' : 'off'} />
      </section>

      <section style={card}>
        <label style={{ fontWeight: 600 }}>Lid angle: {angle}°</label>
        <input type="range" min={0} max={90} step={1} value={angle}
               onChange={e => setAngle(+e.target.value)}
               onMouseUp={e => queueAngle(+(e.target as HTMLInputElement).value)}
               onTouchEnd={e => queueAngle(+(e.target as HTMLInputElement).value)}
               style={{ width: '100%' }} />
      </section>

      <section style={card}>
        <button onClick={water} style={btn}>Water 2 seconds</button>
      </section>

      <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>{status}</p>
    </main>
  );
}

function Stat({ label, v }: { label: string; v: string }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: '#94a3b8' }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700 }}>{v}</div>
    </div>
  );
}

const card: React.CSSProperties = { background: '#1a1e27', borderRadius: 16, padding: 20 };
const btn:  React.CSSProperties = {
  width: '100%', padding: 16, fontSize: 18, fontWeight: 700, color: 'white',
  border: 0, borderRadius: 12, cursor: 'pointer',
  background: 'linear-gradient(180deg,#3b82f6,#1d4ed8)'
};
