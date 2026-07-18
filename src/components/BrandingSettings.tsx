import React, { useState, useEffect, useRef } from 'react';
import { Image, Save, RotateCcw, AlertCircle, CheckCircle, Upload } from 'lucide-react';
import ZustLogo from './ZustLogo';

interface BrandingSettingsProps {
  currentActorId: string;
  onSettingsChanged: (data?: { logoUrl?: string; portalDisplayName?: string }) => void;
}

export default function BrandingSettings({ currentActorId, onSettingsChanged }: BrandingSettingsProps) {
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [portalName, setPortalName] = useState('adminHMD');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setLogoUrlInput(data.logoUrl || '');
        setPortalName(
          (data.portalDisplayName || data.portal_display_name || 'adminHMD').toString().trim() || 'adminHMD'
        );
      }
    } catch (err) {
      console.error('Error fetching system settings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setError(null);

    const nextName = portalName.trim() || 'adminHMD';

    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentActorId
        },
        body: JSON.stringify({
          logoUrl: logoUrlInput,
          portalDisplayName: nextName
        })
      });

      if (res.ok) {
        const data = await res.json();
        const savedName =
          (data.portalDisplayName || data.portal_display_name || nextName).toString().trim() || nextName;
        setLogoUrlInput(data.logoUrl || '');
        setPortalName(savedName);
        setSuccess(true);
        onSettingsChanged({
          logoUrl: data.logoUrl || '',
          portalDisplayName: savedName
        });
        setTimeout(() => setSuccess(false), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        setError(errData.error || 'Failed to update branding settings.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error updating settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (PNG, JPG, GIF, WebP, or SVG).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Logo file is too large (max 8MB).');
      return;
    }

    setUploading(true);
    setSuccess(false);
    setError(null);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/settings/logo-upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentActorId
        },
        body: JSON.stringify({ fileName: file.name, dataUrl })
      });

      if (res.ok) {
        const data = await res.json();
        setLogoUrlInput(data.logoUrl || '');
        if (data.portalDisplayName) setPortalName(data.portalDisplayName);
        setSuccess(true);
        onSettingsChanged({
          logoUrl: data.logoUrl || '',
          portalDisplayName: data.portalDisplayName || portalName
        });
        setTimeout(() => setSuccess(false), 3000);
      } else {
        const errData = await res.json().catch(() => ({}));
        setError(errData.error || 'Failed to upload logo.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error uploading logo.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReset = async () => {
    if (!confirm('Restore the default Zamzam University logo and keep the portal name?')) {
      return;
    }
    setSaving(true);
    setSuccess(false);
    setError(null);

    const nextName = portalName.trim() || 'adminHMD';

    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentActorId
        },
        body: JSON.stringify({ logoUrl: '', portalDisplayName: nextName })
      });

      if (res.ok) {
        const data = await res.json();
        setLogoUrlInput(data.logoUrl || '');
        setPortalName(data.portalDisplayName || nextName);
        setSuccess(true);
        onSettingsChanged({
          logoUrl: '',
          portalDisplayName: data.portalDisplayName || nextName
        });
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (err: any) {
      setError(err.message || 'Error resetting logo.');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <div className="space-y-4">
      <div className="pb-2.5">
        <h2 className="text-sm font-display font-bold flex items-center gap-1.5">
          <Image className="w-4.5 h-4.5" />
          University Branding & Portal Settings
        </h2>
        <p className="text-[10px] mt-0.5 font-medium opacity-70">
          Change the portal name shown in the sidebar and as “{portalName || 'adminHMD'} Control Center”.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        <div className="md:col-span-7 glass-panel rounded-lg p-4 space-y-4">
          {success && (
            <div className="section-subtle text-xs rounded-lg p-2.5 flex gap-2 items-center font-semibold">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>Saved! Sidebar and Control Center now show “{portalName}”.</span>
            </div>
          )}

          {error && (
            <div className="section-subtle text-xs rounded-lg p-2.5 flex gap-2 items-center font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-8 flex justify-center">
              <svg className="animate-spin h-6 w-6" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-5 text-xs">
              <div className="section-subtle rounded-xl p-4 space-y-2">
                <label htmlFor="portalName" className="block font-black mb-1 uppercase tracking-wider text-[11px]">
                  Portal Display Name (changes “Control Center” title)
                </label>
                <input
                  id="portalName"
                  type="text"
                  className="w-full glass-input rounded-xl px-3 py-3 text-sm font-bold"
                  placeholder="e.g. ZUST Admin, adminHMD, Baidoa Portal"
                  maxLength={60}
                  value={portalName}
                  onChange={e => setPortalName(e.target.value)}
                  autoComplete="off"
                />
                <p className="text-[10px] leading-relaxed opacity-70">
                  Preview: <strong>{portalName.trim() || 'adminHMD'} Control Center</strong>
                </p>
              </div>

              <div>
                <label className="block font-bold mb-1.5 uppercase tracking-wider text-[10px]">
                  Upload Brand Logo
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) handleLogoFile(file);
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full section-subtle rounded-xl px-4 py-6 font-bold flex flex-col items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-6 h-6" />
                  <span>{uploading ? 'Uploading…' : 'Choose image file from your computer'}</span>
                  <span className="text-[10px] font-medium opacity-70">PNG, JPG, GIF, WebP, or SVG — max 8MB</span>
                </button>
              </div>

              <div>
                <label htmlFor="logoUrl" className="block font-bold mb-1.5 uppercase tracking-wider text-[10px]">
                  Or Logo URL (optional)
                </label>
                <input
                  id="logoUrl"
                  type="text"
                  className="w-full glass-input rounded-xl px-3 py-2.5 text-xs"
                  placeholder="/uploads/logo.png or https://…"
                  value={logoUrlInput}
                  onChange={e => setLogoUrlInput(e.target.value)}
                />
              </div>

              <div className="flex gap-2.5 pt-1 flex-wrap">
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="bg-zust-blue rounded-xl px-5 py-3 font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 text-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save Portal Name & Branding'}
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={saving || uploading}
                  className="section-subtle rounded-xl px-4 py-3 font-bold flex items-center gap-1.5 transition-all cursor-pointer text-xs disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Logo Only
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="md:col-span-5 glass-panel rounded-lg p-4 space-y-4 text-center">
          <h3 className="font-display font-bold text-xs uppercase tracking-wider text-left pb-2">
            Live Preview
          </h3>

          <div className="section-subtle rounded-xl p-6 flex flex-col items-center justify-center gap-3 min-h-[160px]">
            <ZustLogo size={100} logoUrl={logoUrlInput} />
            <div className="text-left w-full space-y-1">
              <div className="font-display font-bold text-sm leading-none">{portalName || 'adminHMD'}</div>
              <span className="text-[9px] font-bold uppercase tracking-wider opacity-70">ZUST Baidoa Portal</span>
              <div className="text-base font-display font-extrabold pt-2">
                {portalName.trim() || 'adminHMD'} Control Center
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
