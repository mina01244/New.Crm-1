import { useState } from "react";
import { MessageTemplate } from "../types";
import { Plus, Trash2, Edit2, MessageSquareText, Copy, Check, X, Save } from "lucide-react";
import { motion } from "motion/react";
import { logActivity } from "../lib/supabase";

export function TemplateManager({
  templates,
  setTemplates,
}: {
  templates: MessageTemplate[];
  setTemplates: (templates: MessageTemplate[]) => void;
}) {
  const [newTemplate, setNewTemplate] = useState({ name: "", content: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", content: "" });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleAddTemplate = () => {
    if (!newTemplate.name.trim() || !newTemplate.content.trim()) return;
    const newId = Math.random().toString(36).substr(2, 9);
    const added = [
      ...templates,
      {
        id: newId,
        ...newTemplate,
      },
    ];
    setTemplates(added);
    setNewTemplate({ name: "", content: "" });
    logActivity('TEMPLATE_ADDED', { templateId: newId, templateName: newTemplate.name });
  };

  const handleStartEdit = (template: MessageTemplate) => {
    setEditingId(template.id);
    setEditForm({ name: template.name, content: template.content });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm({ name: "", content: "" });
  };

  const handleSaveEdit = (id: string) => {
    if (!editForm.name.trim() || !editForm.content.trim()) return;
    const updated = templates.map((t) =>
      t.id === id ? { ...t, name: editForm.name.trim(), content: editForm.content.trim() } : t
    );
    setTemplates(updated);
    setEditingId(null);
    logActivity('TEMPLATE_UPDATED', { templateId: id, templateName: editForm.name });
  };

  const handleCopy = async (template: MessageTemplate) => {
    try {
      await navigator.clipboard.writeText(template.content);
      setCopiedId(template.id);
      setTimeout(() => {
        setCopiedId((curr) => (curr === template.id ? null : curr));
      }, 2000);
    } catch (err) {
      console.error("Failed to copy template", err);
    }
  };

  const handleDelete = (id: string) => {
    if (editingId === id) setEditingId(null);
    setTemplates(templates.filter((t) => t.id !== id));
    logActivity('TEMPLATE_DELETED', { templateId: id });
  };

  return (
    <div className="w-full lg:w-80 flex flex-col gap-6 shrink-0">
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-cyan-600" />
            Message Templates
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Create pre-defined messages for quick outreach.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 max-h-[400px]">
          {templates.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center text-center bg-slate-50 border border-slate-200 rounded-lg border-dashed">
              <MessageSquareText className="w-6 h-6 text-slate-300 mb-2" />
              <p className="text-slate-400 text-xs">No templates saved yet.</p>
            </div>
          ) : (
            templates.map((template) => (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                key={template.id}
                className="p-3 bg-slate-50 border border-slate-200 rounded-lg hover:border-slate-300 transition-colors relative group"
              >
                {editingId === template.id ? (
                  <div className="flex flex-col gap-2">
                    <input
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      placeholder="اسم القالب"
                      className="w-full bg-white border border-cyan-300 rounded px-2.5 py-1.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                    />
                    <textarea
                      value={editForm.content}
                      onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                      placeholder="محتوى القالب"
                      rows={3}
                      className="w-full bg-white border border-cyan-300 rounded px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 resize-none"
                    />
                    <div className="flex items-center justify-end gap-1.5 mt-1">
                      <button
                        onClick={handleCancelEdit}
                        className="px-2.5 py-1 text-xs rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium flex items-center gap-1 transition-colors"
                      >
                        <X className="w-3 h-3" />
                        إلغاء
                      </button>
                      <button
                        onClick={() => handleSaveEdit(template.id)}
                        disabled={!editForm.name.trim() || !editForm.content.trim()}
                        className="px-2.5 py-1 text-xs rounded bg-cyan-600 hover:bg-cyan-700 text-white font-bold flex items-center gap-1 transition-colors disabled:opacity-50"
                      >
                        <Save className="w-3 h-3" />
                        حفظ
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-start mb-2 pr-1">
                      <span className="text-xs font-bold text-slate-700 bg-slate-200/80 px-2 py-0.5 rounded">
                        {template.name}
                      </span>
                      <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleCopy(template)}
                          className="p-1 text-slate-400 hover:text-cyan-600 rounded hover:bg-slate-200/60 transition-colors"
                          title="نسخ نص القالب"
                        >
                          {copiedId === template.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => handleStartEdit(template)}
                          className="p-1 text-slate-400 hover:text-blue-600 rounded hover:bg-slate-200/60 transition-colors"
                          title="تعديل القالب"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(template.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 rounded hover:bg-slate-200/60 transition-colors"
                          title="حذف القالب"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 line-clamp-3 italic">
                      "{template.content}"
                    </p>
                  </>
                )}
              </motion.div>
            ))
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col gap-3">
          <div>
            <input
              type="text"
              value={newTemplate.name}
              onChange={(e) =>
                setNewTemplate({ ...newTemplate, name: e.target.value })
              }
              placeholder="Template Name (e.g., Welcome)"
              className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all mb-2"
            />
            <textarea
              value={newTemplate.content}
              onChange={(e) =>
                setNewTemplate({ ...newTemplate, content: e.target.value })
              }
              placeholder="Message Content. Use [Name] for name and [Amount] for amount."
              rows={3}
              className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all resize-none"
            />
          </div>
          <button
            onClick={handleAddTemplate}
            disabled={!newTemplate.name || !newTemplate.content}
            className="w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 disabled:bg-slate-300 disabled:text-slate-500 text-white rounded text-xs font-bold shadow-sm flex items-center justify-center gap-1 transition-colors"
          >
            <Plus className="w-3 h-3" />
            Add Template
          </button>
        </div>
      </div>
    </div>
  );
}
