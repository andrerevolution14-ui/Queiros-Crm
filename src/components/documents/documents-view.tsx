"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FolderLock,
  UploadCloud,
  FileText,
  FileSpreadsheet,
  FileImage,
  FileArchive,
  File as FileIcon,
  Search,
  Trash2,
  RotateCcw,
  Download,
  ExternalLink,
  Pencil,
  Check,
  X,
  Cloud,
  CloudOff,
  RefreshCw,
  Loader2,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { useCRM } from "@/components/layout/crm-shell";
import { api } from "@/lib/api-client";
import type { CrmDocument, DocumentStorageStatus } from "@/lib/types";
import {
  DOCUMENT_ACCEPT_ATTR,
  MAX_DOCUMENT_SIZE,
  formatBytes,
  getExtension,
  isInlineViewable,
  titleFromFileName,
  validateDocumentFile,
} from "@/lib/document-utils";
import { cn } from "@/lib/utils";

type View = "active" | "trash";
type Confirm = { doc: CrmDocument; kind: "trash" | "permanent" } | null;
type Toast = { type: "ok" | "error"; text: string } | null;

function fileVisual(fileName: string) {
  const ext = getExtension(fileName);
  if (["xls", "xlsx", "ods", "csv"].includes(ext)) return { Icon: FileSpreadsheet, cls: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/70 dark:border-emerald-900" };
  if (["jpg", "jpeg", "png", "webp", "heic"].includes(ext)) return { Icon: FileImage, cls: "text-violet-600 bg-violet-50 dark:bg-violet-950/40 border-violet-200/70 dark:border-violet-900" };
  if (ext === "zip") return { Icon: FileArchive, cls: "text-amber-600 bg-amber-50 dark:bg-amber-950/40 border-amber-200/70 dark:border-amber-900" };
  if (ext === "pdf") return { Icon: FileText, cls: "text-rose-600 bg-rose-50 dark:bg-rose-950/40 border-rose-200/70 dark:border-rose-900" };
  if (["doc", "docx", "odt", "txt"].includes(ext)) return { Icon: FileText, cls: "text-sky-600 bg-sky-50 dark:bg-sky-950/40 border-sky-200/70 dark:border-sky-900" };
  return { Icon: FileIcon, cls: "text-slate-600 bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800" };
}

function formatDate(value: string | Date | null | undefined) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" });
}

const inputCls =
  "w-full h-10 px-3 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500";

export function DocumentsView() {
  const { businesses, privacyMode } = useCRM();

  const [view, setView] = useState<View>("active");
  const [documents, setDocuments] = useState<CrmDocument[]>([]);
  const [trashCount, setTrashCount] = useState(0);
  const [activeStats, setActiveStats] = useState({ count: 0, size: 0 });
  const [storage, setStorage] = useState<DocumentStorageStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [bizFilter, setBizFilter] = useState("ALL");

  // Upload
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [uploadBizId, setUploadBizId] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edição / confirmação / feedback
  const [editing, setEditing] = useState<{ id: string; title: string; business_id: string } | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<Toast>(null);

  const showToast = useCallback((t: Toast) => {
    setToast(t);
    if (t) setTimeout(() => setToast((cur) => (cur === t ? null : cur)), 4500);
  }, []);

  const load = useCallback(async (which: View) => {
    try {
      const [main, other] = await Promise.all([
        api.getDocuments(which === "trash"),
        api.getDocuments(which !== "trash"),
      ]);
      const active = which === "active" ? main.documents : other.documents;
      const trash = which === "trash" ? main.documents : other.documents;
      setDocuments(main.documents);
      setStorage(main.storage);
      setTrashCount(trash.length);
      setActiveStats({ count: active.length, size: active.reduce((acc, d) => acc + d.size, 0) });
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Erro ao carregar documentos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(view), 0);
    return () => clearTimeout(t);
  }, [view, load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (bizFilter === "NONE" && d.business_id) return false;
      if (bizFilter !== "ALL" && bizFilter !== "NONE" && d.business_id !== bizFilter) return false;
      if (!term) return true;
      return (
        d.title.toLowerCase().includes(term) ||
        d.file_name.toLowerCase().includes(term) ||
        (d.business?.name.toLowerCase().includes(term) ?? false)
      );
    });
  }, [documents, search, bizFilter]);

  // ── Upload ────────────────────────────────────────────────
  const pickFile = (f: File | null | undefined) => {
    if (!f) return;
    const err = validateDocumentFile(f.name, f.size);
    if (err) {
      showToast({ type: "error", text: err });
      return;
    }
    setFile(f);
    if (!title.trim()) setTitle(titleFromFileName(f.name));
  };

  const resetUpload = () => {
    setFile(null);
    setTitle("");
    setProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title.trim() || progress !== null) return;
    setProgress(0);
    try {
      const created = await api.uploadDocument(
        { file, title: title.trim(), business_id: uploadBizId || null },
        setProgress
      );
      resetUpload();
      showToast({
        type: "ok",
        text: created.drive_synced_at
          ? "Documento guardado na base de dados e copiado para o Google Drive."
          : "Documento guardado na base de dados. A cópia no Drive fica pendente.",
      });
      if (view !== "active") setView("active");
      else await load("active");
    } catch (err) {
      setProgress(null);
      showToast({ type: "error", text: err instanceof Error ? err.message : "Erro ao enviar o documento." });
    }
  };

  // ── Ações ─────────────────────────────────────────────────
  const saveEdit = async () => {
    if (!editing || !editing.title.trim()) return;
    setBusyId(editing.id);
    try {
      const updated = await api.updateDocument(editing.id, {
        title: editing.title.trim(),
        business_id: editing.business_id || null,
      });
      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setEditing(null);
    } catch (err) {
      showToast({ type: "error", text: err instanceof Error ? err.message : "Erro ao atualizar." });
    } finally {
      setBusyId(null);
    }
  };

  const runConfirm = async () => {
    if (!confirm) return;
    const { doc, kind } = confirm;
    setBusyId(doc.id);
    try {
      if (kind === "trash") {
        await api.trashDocument(doc.id);
        showToast({ type: "ok", text: "Documento movido para a Reciclagem. Pode restaurá-lo a qualquer momento." });
      } else {
        await api.deleteDocumentPermanently(doc.id);
        showToast({ type: "ok", text: "Documento apagado. Ficou uma cópia em \"_Apagados\" no Google Drive." });
      }
      setConfirm(null);
      await load(view);
    } catch (err) {
      showToast({ type: "error", text: err instanceof Error ? err.message : "Erro ao apagar." });
    } finally {
      setBusyId(null);
    }
  };

  const restore = async (doc: CrmDocument) => {
    setBusyId(doc.id);
    try {
      await api.restoreDocument(doc.id);
      showToast({ type: "ok", text: `"${doc.title}" foi restaurado.` });
      await load(view);
    } catch (err) {
      showToast({ type: "error", text: err instanceof Error ? err.message : "Erro ao restaurar." });
    } finally {
      setBusyId(null);
    }
  };

  const syncNow = async () => {
    setSyncing(true);
    try {
      const res = await api.syncDocuments();
      setStorage(res.storage);
      showToast(
        res.failed > 0
          ? { type: "error", text: `${res.failed} documento(s) não foram copiados para o Drive.` }
          : { type: "ok", text: res.synced > 0 ? `${res.synced} documento(s) copiados para o Drive.` : "Tudo sincronizado." }
      );
      await load(view);
    } catch (err) {
      showToast({ type: "error", text: err instanceof Error ? err.message : "Erro ao sincronizar." });
    } finally {
      setSyncing(false);
    }
  };

  // ── Render ────────────────────────────────────────────────
  const storagePill = (() => {
    if (!storage) return null;
    if (!storage.inCloud) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
          <CloudOff className="w-3.5 h-3.5" />
          Google Drive não encontrado — guardado na base de dados
        </span>
      );
    }
    if (storage.pending > 0) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
          <Cloud className="w-3.5 h-3.5" />
          {storage.pending} por copiar para o Drive
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
        <ShieldCheck className="w-3.5 h-3.5" />
        Cópia no Google Drive em dia
      </span>
    );
  })();

  return (
    <main className="p-3 sm:p-6 lg:p-8 space-y-5 flex-1 max-w-[1600px] mx-auto w-full">
      {/* Resumo + estado da cópia de segurança */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-[#0f172a] border border-slate-200/90 dark:border-slate-800 rounded-2xl px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border border-teal-200/60 dark:border-teal-800/60 flex items-center justify-center shrink-0">
            <FolderLock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-black text-slate-900 dark:text-white">
              {activeStats.count} {activeStats.count === 1 ? "documento" : "documentos"}
              <span className="font-semibold text-slate-500 dark:text-slate-400"> · {formatBytes(activeStats.size)}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              Guardados na base de dados e espelhados na pasta “Documentos CRM” do Google Drive
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {storagePill}
          {storage?.inCloud && (
            <button
              type="button"
              onClick={syncNow}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", syncing && "animate-spin")} />
              Sincronizar
            </button>
          )}
        </div>
      </section>

      {/* Upload */}
      <form
        onSubmit={handleUpload}
        className="bg-white dark:bg-[#0f172a] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-3"
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            pickFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex flex-col sm:flex-row items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-5 text-center cursor-pointer transition-colors",
            isDragging
              ? "border-teal-500 bg-teal-50/70 dark:bg-teal-950/30"
              : "border-slate-200 dark:border-slate-700 hover:border-teal-400 hover:bg-slate-50 dark:hover:bg-slate-900/60"
          )}
        >
          <UploadCloud className="w-7 h-7 text-teal-600 dark:text-teal-400 shrink-0" />
          {file ? (
            <div className="text-sm">
              <span className="font-bold text-slate-900 dark:text-white">{file.name}</span>
              <span className="text-slate-500 dark:text-slate-400"> · {formatBytes(file.size)}</span>
            </div>
          ) : (
            <div className="text-sm text-slate-600 dark:text-slate-300">
              <span className="font-bold text-slate-900 dark:text-white">Arraste o relatório para aqui</span> ou clique para escolher
              <div className="text-[11px] text-slate-400 mt-0.5">
                PDF, Word, Excel, PowerPoint, imagens, TXT, CSV, ZIP · máx. {formatBytes(MAX_DOCUMENT_SIZE)}
              </div>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept={DOCUMENT_ACCEPT_ATTR}
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_240px_auto] gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título do documento (ex.: Relatório Operacional — Outubro)"
            maxLength={200}
            className={inputCls}
            required
          />
          <select value={uploadBizId} onChange={(e) => setUploadBizId(e.target.value)} className={inputCls}>
            <option value="">Sem negócio (Geral)</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={!file || !title.trim() || progress !== null}
              className="flex-1 md:flex-none h-10 px-4 rounded-xl text-sm font-bold bg-teal-600 hover:bg-teal-700 text-white disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {progress !== null ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
              {progress !== null ? (progress < 100 ? `A enviar ${progress}%` : "A guardar…") : "Guardar documento"}
            </button>
            {file && progress === null && (
              <button
                type="button"
                onClick={resetUpload}
                aria-label="Cancelar"
                className="h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
        {progress !== null && (
          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-teal-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}
      </form>

      {/* Barra de filtros */}
      <section className="flex flex-col md:flex-row md:items-center gap-2">
        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          {(["active", "trash"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                if (v === view) return;
                setEditing(null);
                setLoading(true);
                setView(v);
              }}
              className={cn(
                "px-3 h-8 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors",
                view === v
                  ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              {v === "active" ? <FolderLock className="w-3.5 h-3.5" /> : <Trash2 className="w-3.5 h-3.5" />}
              {v === "active" ? "Documentos" : `Reciclagem${trashCount ? ` (${trashCount})` : ""}`}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por título, ficheiro ou negócio…"
            className={cn(inputCls, "pl-9")}
          />
        </div>
        <select value={bizFilter} onChange={(e) => setBizFilter(e.target.value)} className={cn(inputCls, "md:w-56")}>
          <option value="ALL">Todos os negócios</option>
          <option value="NONE">Geral (sem negócio)</option>
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </section>

      {view === "trash" && (
        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
          Os documentos na Reciclagem não são apagados automaticamente. Ao apagar definitivamente, fica sempre uma cópia
          em “_Apagados” no Google Drive.
        </p>
      )}

      {/* Lista */}
      <section className="bg-white dark:bg-[#0f172a] border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> A carregar documentos…
          </div>
        ) : loadError ? (
          <div className="py-16 flex flex-col items-center gap-3 text-sm text-rose-600">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> {loadError}
            </span>
            <button
              type="button"
              onClick={() => load(view)}
              className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            {documents.length === 0
              ? view === "active"
                ? "Ainda não há documentos. Carregue o primeiro relatório operacional acima."
                : "A Reciclagem está vazia."
              : "Nenhum documento corresponde aos filtros."}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((doc) => {
              const { Icon, cls } = fileVisual(doc.file_name);
              const isEditing = editing?.id === doc.id;
              const isBusy = busyId === doc.id;
              const biz = doc.business_id ? businesses.find((b) => b.id === doc.business_id) || doc.business : null;
              const fileUrl = `/api/documents/${doc.id}/file`;
              return (
                <li key={doc.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-900/50">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center shrink-0", cls)}>
                      <Icon className="w-5 h-5" />
                    </div>
                    {isEditing ? (
                      <div className="flex flex-col sm:flex-row gap-2 flex-1 min-w-0">
                        <input
                          autoFocus
                          value={editing.title}
                          onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEdit();
                            if (e.key === "Escape") setEditing(null);
                          }}
                          maxLength={200}
                          className={cn(inputCls, "h-9")}
                        />
                        <select
                          value={editing.business_id}
                          onChange={(e) => setEditing({ ...editing, business_id: e.target.value })}
                          className={cn(inputCls, "h-9 sm:w-52")}
                        >
                          <option value="">Sem negócio (Geral)</option>
                          {businesses.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <div
                          className={cn(
                            "text-sm font-bold text-slate-900 dark:text-white truncate",
                            privacyMode && "blur-[5px] select-none"
                          )}
                          title={privacyMode ? undefined : doc.title}
                        >
                          {doc.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span className={cn("truncate max-w-[220px]", privacyMode && "blur-[4px] select-none")}>{doc.file_name}</span>
                          <span>·</span>
                          <span>{formatBytes(doc.size)}</span>
                          <span>·</span>
                          <span>{view === "trash" ? `Apagado a ${formatDate(doc.deleted_at)}` : formatDate(doc.created_at)}</span>
                          {biz && (
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-bold"
                              style={{ backgroundColor: `${biz.color_code}18`, color: biz.color_code }}
                            >
                              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: biz.color_code }} />
                              {biz.name.split("—")[0].trim()}
                            </span>
                          )}
                          {view === "active" &&
                            (doc.drive_synced_at ? (
                              <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-semibold" title="Cópia no Google Drive">
                                <Cloud className="w-3 h-3" /> Drive
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold" title="Ainda sem cópia no Google Drive">
                                <CloudOff className="w-3 h-3" /> Pendente
                              </span>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 self-end sm:self-auto shrink-0">
                    {isBusy && <Loader2 className="w-4 h-4 animate-spin text-slate-400 mr-1" />}
                    {isEditing ? (
                      <>
                        <IconBtn label="Guardar" onClick={saveEdit} disabled={isBusy || !editing.title.trim()} tone="teal">
                          <Check className="w-4 h-4" />
                        </IconBtn>
                        <IconBtn label="Cancelar" onClick={() => setEditing(null)}>
                          <X className="w-4 h-4" />
                        </IconBtn>
                      </>
                    ) : view === "active" ? (
                      <>
                        {isInlineViewable(doc.mime_type) && (
                          <IconLink label="Abrir" href={fileUrl}>
                            <ExternalLink className="w-4 h-4" />
                          </IconLink>
                        )}
                        <IconLink label="Descarregar" href={`${fileUrl}?download=1`} download>
                          <Download className="w-4 h-4" />
                        </IconLink>
                        <IconBtn
                          label="Editar título e negócio"
                          onClick={() => setEditing({ id: doc.id, title: doc.title, business_id: doc.business_id || "" })}
                          disabled={isBusy}
                        >
                          <Pencil className="w-4 h-4" />
                        </IconBtn>
                        <IconBtn label="Apagar" onClick={() => setConfirm({ doc, kind: "trash" })} disabled={isBusy} tone="rose">
                          <Trash2 className="w-4 h-4" />
                        </IconBtn>
                      </>
                    ) : (
                      <>
                        <IconLink label="Descarregar" href={`${fileUrl}?download=1`} download>
                          <Download className="w-4 h-4" />
                        </IconLink>
                        <button
                          type="button"
                          onClick={() => restore(doc)}
                          disabled={isBusy}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 disabled:opacity-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Restaurar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirm({ doc, kind: "permanent" })}
                          disabled={isBusy}
                          className="h-8 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Apagar de vez
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Confirmação */}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs" onClick={() => !busyId && setConfirm(null)}>
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center shrink-0">
                {confirm.kind === "trash" ? <Trash2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {confirm.kind === "trash" ? "Mover para a Reciclagem?" : "Apagar definitivamente?"}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  <span className="font-bold">“{confirm.doc.title}”</span>{" "}
                  {confirm.kind === "trash"
                    ? "deixa de aparecer na lista, mas pode ser restaurado a qualquer momento a partir da Reciclagem."
                    : "será removido do CRM. Por segurança, a cópia no Google Drive é movida para a pasta “_Apagados” em vez de ser destruída."}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirm(null)}
                disabled={!!busyId}
                className="h-9 px-4 rounded-xl text-sm font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={runConfirm}
                disabled={!!busyId}
                className="h-9 px-4 rounded-xl text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
              >
                {busyId && <Loader2 className="w-4 h-4 animate-spin" />}
                {confirm.kind === "trash" ? "Mover para a Reciclagem" : "Apagar de vez"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          className={cn(
            "fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-2.5 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2",
            toast.type === "ok" ? "bg-slate-900 text-white" : "bg-rose-600 text-white"
          )}
        >
          {toast.type === "ok" ? <ShieldCheck className="w-4 h-4 text-teal-300" /> : <AlertTriangle className="w-4 h-4" />}
          {toast.text}
        </div>
      )}
    </main>
  );
}

function IconBtn({
  label,
  onClick,
  disabled,
  tone,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: "teal" | "rose";
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        "w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer",
        tone === "rose"
          ? "text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          : tone === "teal"
          ? "text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/40"
          : "text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
      )}
    >
      {children}
    </button>
  );
}

function IconLink({
  label,
  href,
  download,
  children,
}: {
  label: string;
  href: string;
  download?: boolean;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target={download ? undefined : "_blank"}
      rel="noopener noreferrer"
      download={download || undefined}
      title={label}
      aria-label={label}
      className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
    >
      {children}
    </a>
  );
}
