import { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Download, Printer, Check, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function QRDisplay() {
  const { user } = useAuth();
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    async function fetchQR() {
      try {
        const res = await api.get('/qr/generate');
        setQrData(res.data);
      } catch (err) {
        console.error('Failed to fetch QR data:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchQR();
  }, []);

  const handleCopy = async () => {
    if (!qrData) return;
    try {
      await navigator.clipboard.writeText(qrData.qr_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const input = document.createElement('input');
      input.value = qrData.qr_url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await api.get('/qr/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `capture-qr-${user?.username || 'code'}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download QR:', err);
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Capture QR Code - ${qrData?.event_name || ''}</title>
          <style>
            body {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            }
            h1 { font-size: 28px; color: #1A1A2E; margin-bottom: 24px; }
            .qr-container { margin: 24px 0; }
            .url { font-size: 14px; color: #6B7280; margin-top: 16px; }
            .brand { font-size: 12px; color: #9CA3AF; margin-top: 32px; }
          </style>
        </head>
        <body>
          <h1>${qrData?.event_name || 'Event'}</h1>
          <div class="qr-container">${printContent.querySelector('svg')?.outerHTML || ''}</div>
          <div class="url">${qrData?.qr_url || ''}</div>
          <div class="brand">Powered by Capture</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.print();
      printWindow.close();
    };
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-card p-8 flex items-center justify-center min-h-[400px]">
        <Loader2 size={32} className="animate-spin text-accent" />
      </div>
    );
  }

  if (!qrData) {
    return (
      <div className="bg-white rounded-xl shadow-card p-8 text-center">
        <p className="text-text-secondary">Failed to load QR code. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-card overflow-hidden animate-slide-up">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-indigo-900 px-8 py-6">
        <h2 className="text-white text-xl font-bold">{qrData.event_name}</h2>
        <p className="text-indigo-200 text-sm mt-1 capitalize">{qrData.event_type} Event</p>
      </div>

      {/* QR Code */}
      <div className="px-8 py-8 flex flex-col items-center">
        <div
          ref={printRef}
          className="bg-white p-6 rounded-2xl border-2 border-gray-100 shadow-subtle inline-block"
        >
          <QRCodeSVG
            value={qrData.qr_url}
            size={256}
            level="H"
            fgColor="#1A1A2E"
            bgColor="#FFFFFF"
            includeMargin={false}
          />
        </div>

        {/* URL Display */}
        <div className="mt-6 w-full max-w-md">
          <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-4 py-3 border border-gray-200">
            <code className="text-xs text-text-secondary truncate flex-1 font-mono">
              {qrData.qr_url}
            </code>
            <button
              onClick={handleCopy}
              className={`shrink-0 p-1.5 rounded-md transition-all duration-200 ${
                copied
                  ? 'bg-success/10 text-success'
                  : 'hover:bg-gray-200 text-text-secondary'
              }`}
              title="Copy link"
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
          {copied && (
            <p className="text-success text-xs mt-1.5 text-center animate-fade-in">
              Link copied to clipboard!
            </p>
          )}
        </div>

        {/* Instructions */}
        <p className="text-text-secondary text-sm text-center mt-6 max-w-sm leading-relaxed">
          Share this QR code with your guests. They can scan it to start capturing moments!
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-6 w-full max-w-md">
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-5 py-2.5 bg-accent text-white rounded-lg
              text-sm font-medium hover:bg-indigo-700 active:scale-[0.98] transition-all duration-200"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>

          <button
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-primary border border-gray-300 rounded-lg
              text-sm font-medium hover:bg-gray-50 active:scale-[0.98] transition-all duration-200
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {downloading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Download size={16} />
            )}
            Download PNG
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-primary border border-gray-300 rounded-lg
              text-sm font-medium hover:bg-gray-50 active:scale-[0.98] transition-all duration-200"
          >
            <Printer size={16} />
            Print
          </button>
        </div>
      </div>
    </div>
  );
}
