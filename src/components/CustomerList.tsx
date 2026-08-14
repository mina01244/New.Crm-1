import { useState } from "react";
import { Customer, MessageTemplate } from "../types";
import { Send, Phone, User, Search, ExternalLink, XCircle, Plus, X, Copy, Check } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "../lib/utils";
import { logActivity } from "../lib/supabase";
import { getTemplateColor } from "../lib/templateColors";

export function CustomerList({
  customers,
  templates,
  showAdvancedTabs,
  onUpdateStatus,
  onAddCustomer,
}: {
  customers: Customer[];
  templates: MessageTemplate[];
  showAdvancedTabs?: boolean;
  onUpdateStatus: (id: string, status: "pending" | "sent" | "completed" | "canceled", extra?: Partial<Customer>) => void;
  onAddCustomer?: (customer: Customer) => void;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [templateIds, setTemplateIds] = useState<{ pending: string; sent: string; completed: string; canceled: string }>({ pending: "", sent: "", completed: "", canceled: "" });
  const [countryCode, setCountryCode] = useState("20");
  const [activeTab, setActiveTab] = useState<"pending" | "sent" | "completed" | "canceled">("pending");
  const [currentPage, setCurrentPage] = useState(1);
  const [actionCustomer, setActionCustomer] = useState<Customer | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: "", phone: "", amount: "" });
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  // If advanced tabs are disabled, ensure we aren't stuck on them
  if (!showAdvancedTabs && (activeTab === "completed" || activeTab === "canceled")) {
    setActiveTab("pending");
  }
  const itemsPerPage = 50;

  const handleTabChange = (tab: "pending" | "sent" | "completed" | "canceled") => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const filteredCustomers = customers.filter(
    (c) => {
      const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.phone.includes(searchTerm);
      if (!matchesSearch) return false;

      if (activeTab === "pending") {
        return c.status === "pending" || !c.status;
      } else {
        return c.status === activeTab;
      }
    }
  );

  const paginatedCustomers = filteredCustomers.slice(0, currentPage * itemsPerPage);

  const handleSendWhatsApp = (customer: Customer) => {
    let text = "";
    const activeTemplateId = templateIds[activeTab];
    let usedTemplate: MessageTemplate | undefined;
    if (activeTemplateId) {
      usedTemplate = templates.find((t) => t.id === activeTemplateId);
      if (usedTemplate) {
        text = usedTemplate.content.replace(/\[Name\]|\[الاسم\]/gi, customer.name);
        if (customer.amount) {
          text = text.replace(/\[Amount\]|\[المبلغ\]/gi, String(customer.amount));
        }
      }
    }
    
    let cleanPhone = customer.phone.replace(/[^\d+]/g, "");
    
    // Format phone: if it starts with 0, replace 0 with country code
    if (cleanPhone.startsWith("0")) {
      cleanPhone = countryCode + cleanPhone.substring(1);
    } else if (!cleanPhone.startsWith("+") && !cleanPhone.startsWith(countryCode) && cleanPhone.length <= 11) {
      cleanPhone = countryCode + cleanPhone;
    }
    
    // wa.me prefers digits only, so remove '+'
    cleanPhone = cleanPhone.replace("+", "");
    
    const url = `https://wa.me/${cleanPhone}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
    
    // Template color matching template frame
    const templateColorKey = usedTemplate?.color || (usedTemplate ? "purple" : undefined);

    onUpdateStatus(customer.id, "sent", {
      lastTemplateId: usedTemplate?.id,
      lastTemplateName: usedTemplate?.name,
      lastTemplateColor: templateColorKey,
      lastSentAt: new Date().toISOString(),
    });

    logActivity('MESSAGE_SENT', { 
      customerId: customer.id, 
      phone: cleanPhone,
      templateName: usedTemplate?.name,
      templateColor: templateColorKey 
    });
    
    try {
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e) {
      console.error("Popup blocked or failed to open", e);
    }
  };

  const pendingCount = customers.filter(c => c.status === "pending" || !c.status).length;
  const sentCount = customers.filter(c => c.status === "sent").length;
  const completedCount = customers.filter(c => c.status === "completed").length;
  const canceledCount = customers.filter(c => c.status === "canceled").length;

  const currentSelectedTemplate = templates.find((t) => t.id === templateIds[activeTab]);
  const currentSelectedColorDef = currentSelectedTemplate ? getTemplateColor(currentSelectedTemplate.color) : null;

  if (customers.length === 0) {
    return (
      <section className="flex-1 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col items-center justify-center p-12 text-center h-[500px]">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
          <User className="w-8 h-8 text-slate-400" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mb-2">No Customers Yet</h3>
        <p className="text-slate-500 max-w-sm">
          Please upload your Excel file from the button at the top to start managing and messaging your contacts.
        </p>
      </section>
    );
  }

  return (
    <section className="flex-1 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col overflow-hidden w-full">
      <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white sticky top-0 z-20">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1">
          <div className="relative flex-1 max-w-md w-full">
            <input
              type="text"
              placeholder="Search by name or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 bg-slate-50 text-slate-800 placeholder:text-slate-400"
            />
            <div className="absolute left-3 top-2.5 text-slate-400">
              <Search className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-center gap-1.5 w-full sm:w-auto flex-wrap">
            <div className="relative flex items-center">
              <select
                value={templateIds[activeTab]}
                onChange={(e) => setTemplateIds(prev => ({ ...prev, [activeTab]: e.target.value }))}
                className="w-full sm:w-auto bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 cursor-pointer font-bold"
              >
                <option value="">بدون قالب (رسالة فارغة)</option>
                {templates.map((t) => {
                  const cDef = getTemplateColor(t.color);
                  return (
                    <option key={t.id} value={t.id}>
                      قالب: {t.name} ({cDef.nameAr})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Template Color Badge Indicator */}
            {currentSelectedColorDef && (
              <div
                className={cn(
                  "hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold shadow-2xs transition-all",
                  currentSelectedColorDef.badgeClass
                )}
                title={`لون إطار القالب المختار: ${currentSelectedColorDef.nameAr}`}
              >
                <span className={cn("w-2 h-2 rounded-full ring-1 ring-white", currentSelectedColorDef.dotClass)} />
                <span>{currentSelectedColorDef.nameAr}</span>
              </div>
            )}

            {templateIds[activeTab] && (
              <button
                onClick={() => {
                  const t = templates.find(item => item.id === templateIds[activeTab]);
                  if (t) {
                    navigator.clipboard.writeText(t.content);
                    setCopiedTemplate(true);
                    setTimeout(() => setCopiedTemplate(false), 2000);
                  }
                }}
                className="p-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-lg transition-colors cursor-pointer"
                title="نسخ نص القالب المحدد"
              >
                {copiedTemplate ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4 text-slate-500" />
                )}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Code:</span>
            <div className="relative">
              <span className="absolute left-2.5 top-1.5 text-xs text-slate-400 font-bold">+</span>
              <input
                type="text"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                placeholder="20"
                className="w-16 pl-6 pr-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                title="Country Code for WhatsApp (default 20 for Egypt)"
              />
            </div>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white rounded-lg text-xs font-bold transition-all shadow-sm shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      <div className="flex items-center gap-2 px-6 border-b border-slate-200 bg-slate-50/50 overflow-x-auto">
        <button
          className={cn(
            "px-4 py-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer",
            activeTab === "pending" ? "border-cyan-500 text-cyan-700" : "border-transparent text-slate-500 hover:text-slate-700"
          )}
          onClick={() => handleTabChange("pending")}
        >
          Pending
          <span className={cn("text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600", activeTab === "pending" && "bg-cyan-100 text-cyan-700")}>
            {pendingCount}
          </span>
        </button>
        <button
          className={cn(
            "px-4 py-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer",
            activeTab === "sent" ? "border-purple-500 text-purple-700" : "border-transparent text-slate-500 hover:text-slate-700"
          )}
          onClick={() => handleTabChange("sent")}
        >
          تم إعلانه (Announced)
          <span className={cn("text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600", activeTab === "sent" && "bg-purple-100 text-purple-700")}>
            {sentCount}
          </span>
        </button>
        {showAdvancedTabs && (
          <>
            <button
              className={cn(
                "px-4 py-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer",
                activeTab === "completed" ? "border-blue-500 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-700"
              )}
              onClick={() => handleTabChange("completed")}
            >
              Completed (مكتمل)
              <span className={cn("text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600", activeTab === "completed" && "bg-blue-100 text-blue-700")}>
                {completedCount}
              </span>
            </button>
            <button
              className={cn(
                "px-4 py-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 cursor-pointer",
                activeTab === "canceled" ? "border-rose-500 text-rose-700" : "border-transparent text-slate-500 hover:text-slate-700"
              )}
              onClick={() => handleTabChange("canceled")}
            >
              Canceled (ملغي)
              <span className={cn("text-[10px] px-2 py-0.5 rounded-full bg-slate-200 text-slate-600", activeTab === "canceled" && "bg-rose-100 text-rose-700")}>
                {canceledCount}
              </span>
            </button>
          </>
        )}
      </div>
      <div className="flex-1 overflow-auto max-h-[600px]">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead className="sticky top-0 bg-slate-50 z-10">
            <tr className="border-b border-slate-200">
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Full Name</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Phone Number</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Amount</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider">Status & Last Message</th>
              <th className="px-6 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white relative">
              {paginatedCustomers.map((customer) => {
                // Determine the template color of the last message sent
                const lastSentColorDef = customer.lastTemplateColor
                  ? getTemplateColor(customer.lastTemplateColor)
                  : customer.lastTemplateId
                  ? getTemplateColor(templates.find((t) => t.id === customer.lastTemplateId)?.color)
                  : null;

                return (
                  <tr
                    key={customer.id}
                    className="hover:bg-slate-50 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900 flex items-center gap-2">
                        {/* Colored dot matching the template frame color for sent customers */}
                        {customer.status === "sent" && lastSentColorDef ? (
                          <span
                            className={cn(
                              "w-2.5 h-2.5 rounded-full shrink-0 shadow-xs ring-2 ring-white",
                              lastSentColorDef.dotClass
                            )}
                            title={`آخر رسالة أُرسلت بقالب (${customer.lastTemplateName || lastSentColorDef.nameAr}) - لون الإطار: ${lastSentColorDef.nameAr}`}
                          />
                        ) : (
                          <User className="w-4 h-4 text-slate-400" />
                        )}
                        <span>{customer.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-sm text-slate-600 flex items-center gap-2">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {customer.phone}
                    </td>
                    <td className="px-6 py-4 font-mono text-sm text-slate-600">
                      {customer.amount ? (
                        <span className="font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-md border border-cyan-100">
                          {customer.amount}
                        </span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {customer.status === "completed" ? (
                        <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full inline-flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-1.5" />
                          مكتمل
                        </span>
                      ) : customer.status === "canceled" ? (
                        <span className="text-[10px] font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full inline-flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1.5" />
                          ملغي
                        </span>
                      ) : customer.status === "sent" ? (
                        <div className="flex flex-col gap-1 items-start">
                          <span className="text-[10px] font-bold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full inline-flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                            تم إعلانه
                          </span>

                          {/* Matching Colored Dot & Template Label */}
                          {lastSentColorDef && (
                            <div
                              className={cn(
                                "text-[10px] px-2 py-0.5 rounded-md border font-bold inline-flex items-center gap-1.5 shadow-2xs",
                                lastSentColorDef.badgeClass
                              )}
                              title={`آخر رسالة تم إرسالها بقالب: ${customer.lastTemplateName || lastSentColorDef.nameAr}`}
                            >
                              <span
                                className={cn(
                                  "w-2 h-2 rounded-full ring-1 ring-white shrink-0",
                                  lastSentColorDef.dotClass
                                )}
                              />
                              <span className="truncate max-w-[120px]">
                                {customer.lastTemplateName || lastSentColorDef.nameAr}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-[10px] font-bold bg-cyan-100 text-cyan-700 px-2 py-0.5 rounded-full inline-flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 mr-1.5" />
                          قيد الانتظار
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {activeTab === "pending" && (
                        <div className="flex items-center justify-end gap-2 opacity-90 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleSendWhatsApp(customer)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold transition-colors shadow-sm bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            WhatsApp
                          </button>
                          <button
                            onClick={() => onUpdateStatus(customer.id, "canceled")}
                            className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-bold transition-colors shadow-sm bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                            title="إلغاء (Cancel)"
                          >
                            <XCircle className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      {activeTab === "sent" && (
                        <div className="flex items-center justify-end gap-2 opacity-90 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleSendWhatsApp(customer)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold transition-colors shadow-sm bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            WhatsApp
                          </button>
                          <button
                            onClick={() => setActionCustomer(customer)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold transition-all shadow-sm bg-slate-800 hover:bg-slate-900 text-white cursor-pointer"
                          >
                            <ExternalLink className="w-3 h-3" />
                            إجراء (Action)
                          </button>
                        </div>
                      )}
                      {(activeTab === "completed" || activeTab === "canceled") && (
                         <span className="text-xs font-medium text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            {filteredCustomers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <p className="text-slate-400 text-sm">No customers found.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        
        {filteredCustomers.length > paginatedCustomers.length && (
          <div className="flex justify-center p-4 border-t border-slate-100 bg-white">
            <button
              onClick={() => setCurrentPage(prev => prev + 1)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              Load More ({filteredCustomers.length - paginatedCustomers.length} remaining)
            </button>
          </div>
        )}
      </div>

      {actionCustomer && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setActionCustomer(null)}>
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200"
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">تفاصيل العميل (Customer Details)</h3>
              <button onClick={() => setActionCustomer(null)} className="text-slate-400 hover:text-slate-600 font-bold p-1 cursor-pointer">&times;</button>
            </div>
            <div className="p-6 flex flex-col gap-5">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col gap-3">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Name</span>
                  <span className="font-bold text-slate-800">{actionCustomer.name}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Phone</span>
                  <span className="font-mono text-sm text-slate-700">{actionCustomer.phone}</span>
                </div>
                {actionCustomer.amount && (
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Amount</span>
                    <span className="font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-md border border-cyan-100">{actionCustomer.amount}</span>
                  </div>
                )}
                {/* Show last template information in action details */}
                {actionCustomer.lastTemplateName && (
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">آخر قالب تم إرساله</span>
                    <div className="flex items-center gap-1.5">
                      {actionCustomer.lastTemplateColor && (
                        <span
                          className={cn(
                            "w-2.5 h-2.5 rounded-full shadow-xs",
                            getTemplateColor(actionCustomer.lastTemplateColor).dotClass
                          )}
                        />
                      )}
                      <span className="font-bold text-slate-800 text-xs">{actionCustomer.lastTemplateName}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="p-6 bg-white flex gap-3 justify-end border-t border-slate-100">
              <button
                onClick={() => {
                  onUpdateStatus(actionCustomer.id, "canceled");
                  setActionCustomer(null);
                }}
                className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded-xl transition-colors border border-rose-200 cursor-pointer"
              >
                Cancel (ملغي)
              </button>
              <button
                onClick={() => {
                  onUpdateStatus(actionCustomer.id, "completed");
                  setActionCustomer(null);
                }}
                className="flex-1 py-2.5 bg-blue-500 hover:bg-blue-600 text-white font-bold rounded-xl transition-colors shadow-sm shadow-blue-500/20 cursor-pointer"
              >
                Approved (مكتمل)
              </button>
            </div>
          </motion.div>
        </div>
      )}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowAddModal(false)}>
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-200"
          >
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">إضافة عميل (Add Customer)</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600 font-bold p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Full Name</label>
                <input 
                  type="text" 
                  value={newCustomer.name}
                  onChange={e => setNewCustomer(prev => ({...prev, name: e.target.value}))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  placeholder="Enter name..."
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Phone Number</label>
                <input 
                  type="text" 
                  value={newCustomer.phone}
                  onChange={e => setNewCustomer(prev => ({...prev, phone: e.target.value}))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  placeholder="e.g. 01012345678"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Amount (Optional)</label>
                <input 
                  type="text" 
                  value={newCustomer.amount}
                  onChange={e => setNewCustomer(prev => ({...prev, amount: e.target.value}))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  placeholder="e.g. 500"
                />
              </div>
            </div>
            <div className="p-6 bg-slate-50 flex gap-3 justify-end border-t border-slate-100">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={!newCustomer.name || !newCustomer.phone}
                onClick={() => {
                  if (onAddCustomer && newCustomer.name && newCustomer.phone) {
                    onAddCustomer({
                      id: crypto.randomUUID(),
                      name: newCustomer.name,
                      phone: newCustomer.phone,
                      amount: newCustomer.amount || undefined,
                      status: "pending"
                    });
                    setNewCustomer({ name: "", phone: "", amount: "" });
                    setShowAddModal(false);
                  }
                }}
                className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-bold rounded-xl transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Add Customer
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </section>
  );
}
