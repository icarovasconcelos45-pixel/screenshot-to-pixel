import { useRef, useState, type ReactNode } from "react";
import { Image as ImageIcon, Upload, Images, X, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PROPOSAL_GALLERY } from "@/lib/solarflow/proposal-document";

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
  multiline?: boolean;
};

export function EditableField({ label, value, onChange, placeholder, className = "", multiline }: FieldProps) {
  const shared = {
    "aria-label": label,
    className: `proposal-editable ${className}`,
    value,
    placeholder,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
  };
  return multiline ? <textarea rows={3} {...shared} /> : <input type="text" {...shared} />;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Não foi possível ler a imagem."));
    }, { once: true });
    reader.addEventListener("error", () => reject(new Error("Não foi possível ler a imagem.")), { once: true });
    reader.readAsDataURL(file);
  });
}

function resizeImage(source: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => {
      const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Não foi possível preparar a imagem."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    }, { once: true });
    image.addEventListener("error", () => reject(new Error("Formato de imagem não suportado.")), { once: true });
    image.src = source;
  });
}

type ImageProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  gallery?: boolean;
};

export function EditableImage({ label, value, onChange, className = "", gallery = true }: ImageProps) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);

  async function upload(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Escolha um arquivo de imagem");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("A imagem deve ter até 10 MB");
      return;
    }
    try {
      onChange(await resizeImage(await readFile(file)));
      setOpen(false);
      toast.success("Imagem atualizada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível carregar a imagem");
    }
  }

  return (
    <div className={`proposal-image ${className}`}>
      <button type="button" className="proposal-image-main" onClick={() => setOpen(!open)} aria-label={`${label}: clique para trocar`}>
        {value ? <img src={value} alt={label} /> : <span><ImageIcon /><strong>{label}</strong><small>Clique para trocar a foto</small></span>}
      </button>
      {open && (
        <div className="proposal-image-picker">
          <div className="proposal-image-picker-head">
            <strong>{label}</strong>
            <button type="button" aria-label={`Fechar opções de ${label}`} onClick={() => setOpen(false)}><X /></button>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()}><Upload />Enviar foto</Button>
          {gallery && (
            <div className="proposal-gallery" aria-label={`Galeria de ${label}`}>
              <p><Images />Escolher da galeria</p>
              <div>
                {PROPOSAL_GALLERY.map((source, index) => (
                  <button type="button" key={source} aria-label={`Usar imagem ${index + 1} da galeria`} onClick={() => { onChange(source); setOpen(false); }}>
                    <img src={source} alt="" />
                  </button>
                ))}
              </div>
            </div>
          )}
          {value && <Button type="button" size="sm" variant="ghost" onClick={() => { onChange(""); setOpen(false); }}><Trash2 />Remover imagem</Button>}
        </div>
      )}
      <input
        ref={input}
        className="proposal-file-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={`${label} - enviar arquivo`}
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}

export function ProposalCardEditor({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`proposal-card ${className}`}>{children}</div>;
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button type="button" className="proposal-add" onClick={onClick}><Plus />{label}</button>;
}

export function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button type="button" className="proposal-remove" aria-label={label} title={label} onClick={onClick}><Trash2 /></button>;
}
