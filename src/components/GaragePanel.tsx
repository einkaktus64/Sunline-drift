import { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import {
  ACCENT_SWATCHES,
  DEFAULT_CUSTOMIZATION,
  PAINT_SWATCHES,
} from '../game/storage';
import type {
  CarBodyStyle,
  CarCustomization,
  HandlingTune,
  PaintFinish,
  RimStyle,
  SpoilerStyle,
} from '../game/types';

interface GaragePanelProps {
  customization: CarCustomization;
  onChange: (next: CarCustomization) => void;
  onClose: () => void;
}

type GarageTab = 'chassis' | 'paint' | 'parts' | 'tune';

const BODY_OPTIONS: Array<{ id: CarBodyStyle; label: string; desc: string }> = [
  { id: 'apex_gt', label: 'Apex GT', desc: 'Sleek wedge' },
  { id: 'baja_rally', label: 'Baja Rally', desc: 'Wide hatch' },
  { id: 'proto_open', label: 'Proto Open', desc: 'Open-wheel' },
];

const SPOILER_OPTIONS: Array<{ id: SpoilerStyle; label: string }> = [
  { id: 'gt_wing', label: 'GT Wing' },
  { id: 'lip', label: 'Ducktail Lip' },
  { id: 'none', label: 'Clean Deck' },
];

const RIM_OPTIONS: Array<{ id: RimStyle; label: string }> = [
  { id: 'five_spoke', label: '5-Spoke' },
  { id: 'turbofan', label: 'Turbofan' },
  { id: 'rally_mesh', label: 'Rally Mesh' },
];

const TUNE_OPTIONS: Array<{ id: HandlingTune; label: string; desc: string }> = [
  { id: 'balanced', label: 'Balanced', desc: 'All-around Trackmania grip & drift' },
  { id: 'grip', label: 'Precision Grip', desc: 'Sharper turn-in, planted rear' },
  { id: 'drift', label: 'Loose Drift', desc: 'Longer slides, stronger turbo exit' },
];

export function GaragePanel({ customization, onChange, onClose }: GaragePanelProps) {
  const [tab, setTab] = useState<GarageTab>('chassis');

  const update = (patch: Partial<CarCustomization>) => {
    onChange({ ...customization, ...patch });
  };

  return (
    <div
      role="dialog"
      aria-label="Car Customization Garage"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 w-[min(680px,94vw)] pointer-events-auto"
    >
      <div className="rounded-2xl bg-[#faf3e8]/95 border border-slate-900/15 shadow-[0_14px_40px_rgba(15,23,42,0.22)] p-4 md:p-5 text-slate-900">
        {/* Header Row: Tabs + Done */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3.5 border-b border-slate-900/10">
          <div className="flex items-center gap-1 bg-slate-900/5 p-1 rounded-xl" role="tablist">
            {(
              [
                ['chassis', 'Chassis'],
                ['paint', 'Paint & Finish'],
                ['parts', 'Wing & Rims'],
                ['tune', 'Handling'],
              ] as Array<[GarageTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 rounded-lg text-xs md:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Reset customization to default"
              onClick={() => onChange({ ...DEFAULT_CUSTOMIZATION })}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-900/5 transition-colors cursor-pointer"
              title="Reset to default"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#e85d44] hover:bg-[#d64e36] text-white text-sm font-display font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              Done
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {tab === 'chassis' && (
          <div className="grid grid-cols-3 gap-2.5">
            {BODY_OPTIONS.map((opt) => {
              const active = customization.bodyStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update({ bodyStyle: opt.id })}
                  className={`text-left px-3.5 py-3 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-white border-[#e85d44] ring-1 ring-[#e85d44]/40'
                      : 'bg-white/60 border-slate-900/10 hover:bg-white'
                  }`}
                >
                  <div className="font-display font-bold text-sm text-slate-900">{opt.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'paint' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-500 mb-1.5">Primary Paint</div>
                <div className="flex items-center gap-2">
                  {PAINT_SWATCHES.map((s) => (
                    <button
                      key={s.hex}
                      type="button"
                      aria-label={`Primary color ${s.name}`}
                      onClick={() => update({ primaryColor: s.hex })}
                      className={`w-8 h-8 rounded-lg border transition-transform cursor-pointer ${
                        customization.primaryColor === s.hex
                          ? 'scale-110 border-slate-900 ring-2 ring-[#e85d44]'
                          : 'border-slate-900/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: s.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500 mb-1.5">Finish</div>
                <div className="flex items-center gap-1 bg-slate-900/5 p-1 rounded-lg">
                  {(['gloss', 'satin'] as PaintFinish[]).map((fin) => (
                    <button
                      key={fin}
                      type="button"
                      onClick={() => update({ paintFinish: fin })}
                      className={`px-3 py-1 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                        customization.paintFinish === fin
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {fin}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-500 mb-1.5">Accent Stripe</div>
              <div className="flex items-center gap-2">
                {ACCENT_SWATCHES.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    aria-label={`Accent color ${s.name}`}
                    onClick={() => update({ accentColor: s.hex })}
                    className={`w-7 h-7 rounded-lg border transition-transform cursor-pointer ${
                      customization.accentColor === s.hex
                        ? 'scale-110 border-slate-900 ring-2 ring-[#e85d44]'
                        : 'border-slate-900/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: s.hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'parts' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-1.5">Rear Spoiler</div>
              <div className="grid grid-cols-3 gap-1.5">
                {SPOILER_OPTIONS.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => update({ spoilerStyle: sp.id })}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                      customization.spoilerStyle === sp.id
                        ? 'bg-white border-[#e85d44] text-slate-900'
                        : 'bg-white/60 border-slate-900/10 text-slate-600 hover:bg-white'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-500 mb-1.5">Wheel Rims</div>
              <div className="grid grid-cols-3 gap-1.5">
                {RIM_OPTIONS.map((rim) => (
                  <button
                    key={rim.id}
                    type="button"
                    onClick={() => update({ rimStyle: rim.id })}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                      customization.rimStyle === rim.id
                        ? 'bg-white border-[#e85d44] text-slate-900'
                        : 'bg-white/60 border-slate-900/10 text-slate-600 hover:bg-white'
                    }`}
                  >
                    {rim.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'tune' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {TUNE_OPTIONS.map((opt) => {
              const active = customization.handlingTune === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update({ handlingTune: opt.id })}
                  className={`text-left px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-white border-[#e85d44] ring-1 ring-[#e85d44]/40'
                      : 'bg-white/60 border-slate-900/10 hover:bg-white'
                  }`}
                >
                  <div className="font-display font-bold text-sm text-slate-900">{opt.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5 leading-snug">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
