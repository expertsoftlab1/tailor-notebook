import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Download,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Customer, LanguageCode } from '../types';
import {
  compressImageFile,
  createExtraId,
  deleteDesignPhoto,
  DesignPhotoRecord,
  loadDesignPhotos,
  saveDesignPhoto,
} from '../services/shopExtrasService';
import { formatDDMMYYYY, getTodayDateStr } from '../utils/dailySchedule';
import { useBackHandler } from '../utils/backNavigation';
import { DateDisplayInput } from './DateDisplayInput';

interface DesignPhotosViewProps {
  uid: string;
  lang: LanguageCode;
  customers: Customer[];
  onBack: () => void;
}

export function DesignPhotosView({
  uid,
  lang,
  customers,
  onBack,
}: DesignPhotosViewProps) {
  const isUr = lang === 'ur';
  const [photos, setPhotos] = useState<DesignPhotoRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Add modal
  const [addOpen, setAddOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualSerial, setManualSerial] = useState('');
  const [date, setDate] = useState(getTodayDateStr());
  const [note, setNote] = useState('');
  const [previewDataUrl, setPreviewDataUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Fullscreen preview
  const [activePhoto, setActivePhoto] = useState<DesignPhotoRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useBackHandler(addOpen, 'design-photos-add', () => setAddOpen(false));
  useBackHandler(Boolean(activePhoto), 'design-photos-preview', () => {
    setActivePhoto(null);
    setConfirmDeleteId(null);
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    loadDesignPhotos(uid)
      .then((rows) => {
        if (active) setPhotos(rows);
      })
      .catch(() => {
        if (active) setPhotos([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [uid]);

  const sortedCustomers = useMemo(() => {
    return [...customers].sort((a, b) => {
      const sa = Number.parseInt(String(a.serialNumber || a.customerNumber || 0), 10) || 0;
      const sb = Number.parseInt(String(b.serialNumber || b.customerNumber || 0), 10) || 0;
      return sa - sb;
    });
  }, [customers]);

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return photos;
    return photos.filter((p) => {
      return (
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.serialNumber || '').toLowerCase().includes(q) ||
        (p.note || '').toLowerCase().includes(q)
      );
    });
  }, [photos, searchQuery]);

  const openAddModal = () => {
    setSelectedCustomerId('');
    setManualName('');
    setManualSerial('');
    setDate(getTodayDateStr());
    setNote('');
    setPreviewDataUrl('');
    setError(null);
    setAddOpen(true);
  };

  const handleCustomerChange = (cid: string) => {
    setSelectedCustomerId(cid);
    const matched = customers.find((c) => c.id === cid);
    if (matched) {
      setManualName(matched.name || '');
      setManualSerial(String(matched.serialNumber || matched.customerNumber || ''));
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressImageFile(file, 960, 0.74);
      setPreviewDataUrl(compressed);
    } catch {
      setError(isUr ? 'یہ تصویر لوڈ نہیں ہو سکی۔' : 'Could not load this image.');
    }
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewDataUrl) {
      setError(isUr ? 'پہلے کپڑے یا ڈیزائن کی تصویر منتخب کریں۔' : 'Please pick a photo first.');
      return;
    }
    const finalName = manualName.trim() || (isUr ? 'عام ڈیزائن' : 'General Design');
    setSaving(true);
    setError(null);
    try {
      const record: DesignPhotoRecord = {
        id: createExtraId('photo'),
        ownerId: uid,
        customerId: selectedCustomerId,
        customerName: finalName,
        serialNumber: manualSerial.trim(),
        date: date || getTodayDateStr(),
        note: note.trim(),
        dataUrl: previewDataUrl,
        createdAt: new Date().toISOString(),
      };
      await saveDesignPhoto(record);
      setPhotos((prev) => [record, ...prev]);
      setAddOpen(false);
    } catch {
      setError(isUr ? 'تصویر محفوظ نہیں ہو سکی۔' : 'Could not save photo.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDesignPhoto(id);
      setPhotos((prev) => prev.filter((p) => p.id !== id));
      setActivePhoto(null);
      setConfirmDeleteId(null);
    } catch {
      // ignore
    }
  };

  const handleDownload = (photo: DesignPhotoRecord) => {
    const link = document.createElement('a');
    link.href = photo.dataUrl;
    const slug = (photo.customerName || 'design').replace(/\s+/g, '-').toLowerCase();
    link.download = `design-${photo.serialNumber || slug}.jpg`;
    link.click();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200/80 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{isUr ? 'واپس' : 'Back'}</span>
        </button>

        <h2 className="text-base font-bold text-[#2E3A78] truncate">
          {isUr ? 'کپڑے / ڈیزائن فوٹو' : 'Fabric & Design Photos'}
        </h2>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs font-semibold cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isUr ? 'نئی فوٹو' : 'Add Photo'}</span>
        </button>
      </div>

      {/* Info & Search */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isUr ? 'نام، سیریل نمبر یا نوٹ تلاش کریں...' : 'Search by name, serial #, or note...'}
            className="w-full min-h-[44px] ps-10 pe-9 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="w-7 h-7 rounded-full hover:bg-slate-200/70 flex items-center justify-center text-slate-500 absolute top-1/2 -translate-y-1/2 end-2 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <p className="text-xs text-slate-500">
          {isUr
            ? 'تمام تصویریں آف لائن فون میں محفوظ رہتی ہیں تاکہ انٹرنیٹ کے بغیر بھی کھلیں۔'
            : 'Photos are compressed and saved offline on this device for instant access.'}
        </p>
      </section>

      {/* Gallery Grid */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center text-sm text-slate-500">
          {isUr ? 'لوڈ ہو رہا ہے...' : 'Loading photos...'}
        </div>
      ) : filteredPhotos.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#f4f7fc] text-[#2E3A78] mx-auto flex items-center justify-center">
            <ImageIcon className="w-7 h-7" />
          </div>
          <p className="text-sm font-semibold text-slate-800">
            {photos.length === 0
              ? isUr
                ? 'ابھی کوئی ڈیزائن یا کپڑے کی فوٹو محفوظ نہیں'
                : 'No design or fabric photos saved yet'
              : isUr
                ? 'تلاش کے مطابق کوئی تصویر نہیں ملی'
                : 'No photos match your search'}
          </p>
          {photos.length === 0 && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3A78] text-white text-xs font-semibold cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{isUr ? 'پہلی تصویر شامل کریں' : 'Add First Photo'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {filteredPhotos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => {
                setActivePhoto(photo);
                setConfirmDeleteId(null);
              }}
              className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs text-start hover:border-[#2E3A78]/50 transition-colors cursor-pointer group"
            >
              <div className="aspect-square bg-slate-100 overflow-hidden relative">
                <img
                  src={photo.dataUrl}
                  alt={photo.customerName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
                {photo.serialNumber && (
                  <span
                    dir="ltr"
                    className="absolute top-2 start-2 px-2 py-0.5 rounded-lg bg-[#2E3A78]/90 text-white text-[11px] font-mono font-bold tabular-nums"
                  >
                    #{photo.serialNumber}
                  </span>
                )}
              </div>
              <div className="p-2.5 space-y-0.5">
                <p className="text-xs font-bold text-slate-900 truncate">{photo.customerName}</p>
                {photo.note && (
                  <p className="text-[11px] text-slate-500 truncate">{photo.note}</p>
                )}
                <p dir="ltr" className="text-[10px] text-slate-400 tabular-nums text-start">
                  {formatDDMMYYYY(photo.date)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Add Photo Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setAddOpen(false)}
        >
          <div
            className="bg-white w-full sm:max-w-md max-h-[92vh] rounded-t-3xl sm:rounded-3xl shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {isUr ? 'نئی کپڑے / ڈیزائن فوٹو' : 'Add Fabric / Design Photo'}
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePhoto} className="p-5 overflow-y-auto space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {error}
                </div>
              )}

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#2E3A78] bg-slate-50 hover:bg-[#f4f7fc] transition-colors overflow-hidden cursor-pointer"
                >
                  {previewDataUrl ? (
                    <img
                      src={previewDataUrl}
                      alt="Preview"
                      className="w-full h-52 object-cover"
                    />
                  ) : (
                    <div className="py-10 px-4 flex flex-col items-center justify-center gap-2 text-slate-600">
                      <Camera className="w-8 h-8 text-[#2E3A78]" />
                      <span className="text-xs font-semibold">
                        {isUr ? 'کیمرہ یا گیلری سے تصویر منتخب کریں' : 'Pick photo from Camera or Gallery'}
                      </span>
                    </div>
                  )}
                </button>
              </div>

              {sortedCustomers.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isUr ? 'کسٹمر منتخب کریں (اختیاری)' : 'Link Customer (Optional)'}
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => handleCustomerChange(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                  >
                    <option value="">
                      {isUr ? '-- خود نام لکھیں --' : '-- Manual / General --'}
                    </option>
                    {sortedCustomers.map((c) => (
                      <option key={c.id} value={c.id}>
                        #{c.serialNumber || c.customerNumber} · {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isUr ? 'نام / عنوان' : 'Name / Title'}
                  </label>
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder={isUr ? 'مثلاً علی یا کالر ڈیزائن' : 'e.g. Ali or Collar Design'}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isUr ? 'سیریل #' : 'Serial #'}
                  </label>
                  <input
                    type="text"
                    value={manualSerial}
                    onChange={(e) => setManualSerial(e.target.value)}
                    placeholder="12"
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'تاریخ' : 'Date'}
                </label>
                <DateDisplayInput
                  value={date}
                  onChange={setDate}
                  ariaLabel={isUr ? 'تاریخ' : 'Date'}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'نوٹ (کالر، کف، رنگ وغیرہ)' : 'Note (Collar, cuff, color...)'}
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={isUr ? 'تفصیل لکھیں...' : 'Fabric or stitching style note...'}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[46px] rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving
                  ? isUr
                    ? 'محفوظ ہو رہا ہے...'
                    : 'Saving...'
                  : isUr
                    ? 'تصویر محفوظ کریں'
                    : 'Save Photo'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Photo Preview Modal */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setActivePhoto(null);
            setConfirmDeleteId(null);
          }}
        >
          <div
            className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {activePhoto.serialNumber ? `#${activePhoto.serialNumber} · ` : ''}
                  {activePhoto.customerName}
                </p>
                <p dir="ltr" className="text-xs text-slate-500 tabular-nums text-start">
                  {formatDDMMYYYY(activePhoto.date)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActivePhoto(null);
                  setConfirmDeleteId(null);
                }}
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-950 flex items-center justify-center max-h-[60vh] overflow-hidden">
              <img
                src={activePhoto.dataUrl}
                alt={activePhoto.customerName}
                className="max-h-[60vh] w-auto object-contain"
              />
            </div>

            <div className="p-4 space-y-3">
              {activePhoto.note && (
                <p className="text-xs text-slate-700 bg-slate-50 rounded-xl p-3">
                  {activePhoto.note}
                </p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(activePhoto)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{isUr ? 'سیو کریں' : 'Download'}</span>
                </button>

                {confirmDeleteId === activePhoto.id ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(activePhoto.id)}
                    className="min-h-[44px] px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {isUr ? 'پکا ڈیلیٹ' : 'Confirm'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(activePhoto.id)}
                    className="min-h-[44px] px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{isUr ? 'ڈیلیٹ' : 'Delete'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
