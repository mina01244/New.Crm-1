import { useState } from "react";
import { MessageTemplate, TemplateColorKey } from "../types";
import { Plus, Trash2, Edit2, MessageSquareText, Copy, Check, X, Save, Palette } from "lucide-react";
import { motion } from "motion/react";
import { logActivity } from "../lib/supabase";
import { COLOR_LIST, getTemplateColor } from "../lib/templateColors";
import { cn } from "../lib/utils";

export function TemplateManager({
  templates,
  setTemplates,
}: {
  templates: MessageTemplate[];
  setTemplates: (templates: MessageTemplate[]) => void;
}) {
  const [newTemplate, setNewTemplate] = useState<{ name: string; content: string; color: TemplateColorKey }>({
    name: "",
    content: "",
    color: "purple",
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ name: string; content: string; color: TemplateColorKey }>({
    name: "",
    content: "",
    color: "purple",
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleAddTemplate = () => {
    if (!newTemplate.name.trim() || !newTemplate.content.trim()) return;
    const newId = Math.random().toString(36).substr(2, 9);
    const added = [
      ...templates,
      {
        id: newId,
        name: newTemplate.name.trim(),
        content: newTemplate.content.trim(),
        color: newTemplate.color,
      },
    ];
    setTemplates(added);
    setNewTemplate({ name: "", content: "", color: "purple" });
    logActivity('TEMPLATE_ADDED', { templateId: newId, templateName: newTemplate.name, color: newTemplate.color });
  };

  const handleStartEdit = (template: MessageTemplate) => {
    setEditingId(template.id);
    setEditForm({
      name: template.name,
      content: template.content,
      color: (template.color as TemplateColorKey) || "purple",
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm({ name: "", content: "", color: "purple" });
  };

  const handleSaveEdit = (id: string) => {
    if (!editForm.name.trim() || !editForm.content.trim()) return;
    const updated = templates.map((t) =>
      t.id === id
        ? {
            ...t,
            name: editForm.name.trim(),
            content: editForm.content.trim(),
            color: editForm.color,
          }
        : t
    );
    setTemplates(updated);
    setEditingId(null);
    logActivity('TEMPLATE_UPDATED', { templateId: id, templateName: editForm.name, color: editForm.color });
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
          <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-cyan-600" />
            قوالب الرسائل (Templates)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            خصص إطار وألوان قوالب الرسائل للتمييز السريع عند الإرسال.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 max-h-[420px]">
          {templates.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center text-center bg-slate-50 border border-slate-200 rounded-lg border-dashed">
              <MessageSquareText className="w-6 h-6 text-slate-300 mb-2" />
              <p className="text-slate-400 text-xs">لا توجد قوالب محفوظة حتى الآن.</p>
            </div>
          ) : (
            templates.map((template) => {
              const colorDef = getTemplateColor(template.color);
              const isEditing = editingId === template.id;

              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  key={template.id}
                  className={cn(
                    "p-3 rounded-lg transition-all relative group border-2 shadow-xs",
                    colorDef.borderClass,
                    colorDef.bgLightClass
                  )}
                >
                  {isEditing ? (
                    <div className="flex flex-col gap-2.5">
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder="اسم القالب"
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800 font-bold focus:outline-none focus:ring-2 focus:ring-cyan-500/30"
                      />
                      <textarea
                        value={editForm.content}
                        onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                        placeholder="محتوى القالب ([Name] للاسم، [Amount] للمبلغ)"
                        rows={3}
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 resize-none"
                      />

                      {/* Color Picker during Edit */}
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                          <Palette className="w-3 h-3 text-slate-400" />
                          لون إطار القالب والنقطة:
                        </label>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {COLOR_LIST.map((c) => (
                            <button
                              key={c.key}
                              type="button"
                              onClick={() => setEditForm({ ...editForm, color: c.key })}
                              className={cn(
                                "w-5 h-5 rounded-full transition-transform flex items-center justify-center shadow-xs",
                                c.dotClass,
                                editForm.color === c.key ? "ring-2 ring-offset-1 ring-slate-700 scale-110" : "opacity-80 hover:opacity-100"
                              )}
                              title={c.nameAr}
                            >
                              {editForm.color === c.key && <Check className="w-3 h-3 text-white stroke-[3]" />}
                            </button>
                          ))}
                        </div>
                      </div>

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
                          className="px-2.5 py-1 text-xs rounded bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-bold flex items-center gap-1 transition-colors disabled:opacity-50"
                        >
                          <Save className="w-3 h-3" />
                          حفظ
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between items-start mb-2 pr-1 gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={cn(
                              "w-2.5 h-2.5 rounded-full shadow-xs shrink-0 ring-2 ring-white",
                              colorDef.dotClass
                            )}
                            title={`لون القالب: ${colorDef.nameAr}`}
                          />
                          <span className="text-xs font-bold text-slate-800 bg-white/90 border border-slate-200 px-2 py-0.5 rounded shadow-2xs">
                            {template.name}
                          </span>
                          <span className={cn("text-[10px] px-1.5 py-0.2 rounded font-medium border", colorDef.badgeClass)}>
                            {colorDef.nameAr}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 bg-white/80 backdrop-blur-xs rounded p-0.5 border border-slate-200/60 shadow-2xs">
                          <button
                            onClick={() => handleCopy(template)}
                            className="p-1 text-slate-500 hover:text-cyan-600 rounded hover:bg-slate-100 transition-colors"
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
                            className="p-1 text-slate-500 hover:text-blue-600 rounded hover:bg-slate-100 transition-colors"
                            title="تعديل القالب"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(template.id)}
                            className="p-1 text-slate-500 hover:text-rose-500 rounded hover:bg-slate-100 transition-colors"
                            title="حذف القالب"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700 line-clamp-3 italic bg-white/60 p-2 rounded border border-slate-200/50">
                        "{template.content}"
                      </p>
                    </>
                  )}
                </motion.div>
              );
            })
          )}
        </div>

        {/* Add Template Section */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col gap-3">
          <div>
            <input
              type="text"
              value={newTemplate.name}
              onChange={(e) =>
                setNewTemplate({ ...newTemplate, name: e.target.value })
              }
              placeholder="اسم القالب (مثال: عرض الترحيب)"
              className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all mb-2"
            />
            <textarea
              value={newTemplate.content}
              onChange={(e) =>
                setNewTemplate({ ...newTemplate, content: e.target.value })
              }
              placeholder="نص الرسالة. استخدم [Name] أو [الاسم]، و [Amount] أو [المبلغ]"
              rows={3}
              className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all resize-none mb-2.5"
            />

            {/* Color selector for new template */}
            <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded border border-slate-200">
              <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                <Palette className="w-3 h-3 text-cyan-600" />
                لون الإطار والنقطة:
              </span>
              <div className="flex items-center gap-1.5">
                {COLOR_LIST.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setNewTemplate({ ...newTemplate, color: c.key })}
                    className={cn(
                      "w-5 h-5 rounded-full transition-transform flex items-center justify-center shadow-xs",
                      c.dotClass,
                      newTemplate.color === c.key ? "ring-2 ring-offset-1 ring-slate-700 scale-110" : "opacity-75 hover:opacity-100"
                    )}
                    title={c.nameAr}
                  >
                    {newTemplate.color === c.key && <Check className="w-3 h-3 text-white stroke-[3]" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={handleAddTemplate}
            disabled={!newTemplate.name.trim() || !newTemplate.content.trim()}
            className="w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 disabled:bg-slate-300 disabled:text-slate-500 text-white rounded text-xs font-bold shadow-sm flex items-center justify-center gap-1 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            إضافة قالب جديد
          </button>
        </div>
      </div>
    </div>
  );
}

