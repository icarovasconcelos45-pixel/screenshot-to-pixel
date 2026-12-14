import { useState, type CSSProperties } from "react";
import { ChevronDown, Palette, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  createDefaultProposalAppearance,
  mixProposalColors,
  proposalAppearanceSchema,
  proposalContrastColor,
  proposalFontFamily,
  proposalPageDimensions,
  type ProposalAppearance,
} from "@/lib/solarflow/proposal-appearance";

const COLOR_PRESETS = [
  { name: "Verde", primary: "#2E9E2E", secondary: "#0F1E2E" },
  { name: "Solar", primary: "#F59E0B", secondary: "#7C2D12" },
  { name: "Oceano", primary: "#0284C7", secondary: "#172554" },
  { name: "Grafite", primary: "#475569", secondary: "#18181B" },
];

type ProposalThemeStyle = CSSProperties & {
  "--proposal-green": string;
  "--proposal-navy": string;
  "--proposal-paper": string;
  "--proposal-soft": string;
  "--proposal-line": string;
  "--proposal-muted": string;
  "--proposal-on-primary": string;
  "--proposal-on-secondary": string;
  "--proposal-radius": string;
  "--proposal-aspect": string;
  "--proposal-font": string;
};

export function proposalAppearanceStyle(appearance: ProposalAppearance): ProposalThemeStyle {
  const page = proposalPageDimensions(appearance);
  return {
    "--proposal-green": appearance.primaryColor,
    "--proposal-navy": appearance.secondaryColor,
    "--proposal-paper": appearance.paperColor,
    "--proposal-soft": mixProposalColors(appearance.primaryColor, appearance.paperColor, 0.06),
    "--proposal-line": mixProposalColors(appearance.primaryColor, appearance.paperColor, 0.18),
    "--proposal-muted": mixProposalColors(appearance.secondaryColor, appearance.paperColor, 0.62),
    "--proposal-on-primary": proposalContrastColor(appearance.primaryColor),
    "--proposal-on-secondary": proposalContrastColor(appearance.secondaryColor),
    "--proposal-radius": appearance.cornerStyle === "rounded" ? "9px" : "0px",
    "--proposal-aspect": `${page.width} / ${page.height}`,
    "--proposal-font": proposalFontFamily(appearance.font),
  };
}

type Props = {
  appearance: ProposalAppearance;
  onChange: (appearance: ProposalAppearance) => void;
};

export function ProposalAppearanceEditor({ appearance, onChange }: Props) {
  const [open, setOpen] = useState(false);

  function change(key: keyof ProposalAppearance, value: string) {
    const parsed = proposalAppearanceSchema.safeParse({ ...appearance, [key]: value });
    if (parsed.success) onChange(parsed.data);
  }

  return <section className="proposal-appearance" aria-label="Personalização visual da proposta">
    <button type="button" className="proposal-appearance-toggle" onClick={() => setOpen((current) => !current)} aria-expanded={open} aria-controls="proposal-appearance-controls">
      <Palette /><span><strong>Personalizar aparência</strong><small>Fonte, cores e formato para a identidade de cada empresa</small></span><ChevronDown className={open ? "is-open" : ""} />
    </button>
    {open && <div className="proposal-appearance-controls" id="proposal-appearance-controls">
      <div className="proposal-preset-row" aria-label="Paletas prontas">
        <span>Paletas prontas</span>
        <div>{COLOR_PRESETS.map((preset) => <button type="button" key={preset.name} onClick={() => onChange({ ...appearance, primaryColor: preset.primary, secondaryColor: preset.secondary })} aria-label={`Usar paleta ${preset.name}`}><i style={{ background: preset.primary }} /><i style={{ background: preset.secondary }} />{preset.name}</button>)}</div>
      </div>
      <div className="proposal-appearance-grid">
        <label><span>Fonte</span><select aria-label="Fonte da proposta" value={appearance.font} onChange={(event) => change("font", event.target.value)}><option value="manrope">Manrope — moderna</option><option value="arial">Arial — neutra</option><option value="georgia">Georgia — clássica</option><option value="courier">Courier New — técnica</option></select></label>
        <label><span>Formato do papel</span><select aria-label="Formato do papel" value={appearance.pageSize} onChange={(event) => change("pageSize", event.target.value)}><option value="a4">A4</option><option value="a5">A5</option><option value="letter">Carta</option></select></label>
        <label><span>Orientação</span><select aria-label="Orientação do papel" value={appearance.orientation} onChange={(event) => change("orientation", event.target.value)}><option value="portrait">Retrato</option><option value="landscape">Paisagem</option></select></label>
        <label><span>Cantos dos cartões</span><select aria-label="Cantos dos cartões" value={appearance.cornerStyle} onChange={(event) => change("cornerStyle", event.target.value)}><option value="rounded">Arredondados</option><option value="square">Retos</option></select></label>
      </div>
      <div className="proposal-color-grid">
        <label><span>Cor de destaque</span><div><input type="color" aria-label="Cor de destaque" value={appearance.primaryColor} onChange={(event) => change("primaryColor", event.target.value)} /><code>{appearance.primaryColor.toUpperCase()}</code></div></label>
        <label><span>Cor dos títulos</span><div><input type="color" aria-label="Cor dos títulos" value={appearance.secondaryColor} onChange={(event) => change("secondaryColor", event.target.value)} /><code>{appearance.secondaryColor.toUpperCase()}</code></div></label>
        <label><span>Cor do papel</span><div><input type="color" aria-label="Cor do papel" value={appearance.paperColor} onChange={(event) => change("paperColor", event.target.value)} /><code>{appearance.paperColor.toUpperCase()}</code></div></label>
      </div>
      <div className="proposal-appearance-footer"><p>A aparência acompanha o modelo e também é usada no PDF.</p><Button type="button" variant="ghost" size="sm" onClick={() => onChange(createDefaultProposalAppearance())}><RotateCcw />Restaurar padrão</Button></div>
    </div>}
  </section>;
}
