import React, { useState } from 'react';
import { Flag } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Input, Textarea } from '../common/Input';
import { useStore } from '../../context/StoreContext';
import { validateRequiredText, validateEmail } from '../../utils/marketplaceHelpers';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: 'shop' | 'product';
  targetId: string;
  targetName: string;
  shopId?: string;
  shopName?: string;
}

const REASONS = [
  'Inaccurate product description or pricing',
  'Counterfeit or misleading listing',
  'Shop closed or unresponsive contact details',
  'Inappropriate content or images',
  'Other marketplace policy concern',
];

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  targetType,
  targetId,
  targetName,
  shopId,
  shopName,
}) => {
  const { userProfile, submitReport } = useStore();
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [reporterName, setReporterName] = useState(userProfile?.fullName || '');
  const [reporterEmail, setReporterEmail] = useState(userProfile?.email || '');
  const [fieldErrors, setFieldErrors] = useState<{
    details?: string;
    email?: string;
  }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const detailsCheck = validateRequiredText(details, 'Report Details', 5);
    const emailCheck = reporterEmail.trim()
      ? validateEmail(reporterEmail)
      : { valid: true };

    if (!detailsCheck.valid || !emailCheck.valid) {
      setFieldErrors({
        details: detailsCheck.error,
        email: emailCheck.error,
      });
      return;
    }

    setFieldErrors({});
    submitReport({
      targetType,
      targetId,
      targetName,
      shopId,
      shopName,
      reporterName: reporterName.trim() || 'Marketplace Visitor',
      reporterEmail: reporterEmail.trim() || undefined,
      reason,
      details: details.trim(),
    });
    setDetails('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Report ${targetType === 'shop' ? 'Shop' : 'Product'}`}
      subtitle={`Flagging: ${targetName}`}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-[11px] uppercase tracking-[0.18em] text-ivory-300 font-medium">
            Reason for Report
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full bg-obsidian-950 border border-ivory-100/15 focus:border-gold-400 px-3.5 py-2.5 text-sm text-ivory-50 outline-none rounded-sm"
          >
            {REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <Textarea
          label="Additional Details *"
          rows={3}
          required
          placeholder="Please describe what needs admin review..."
          value={details}
          error={fieldErrors.details}
          onChange={(e) => {
            setDetails(e.target.value);
            if (fieldErrors.details) setFieldErrors((p) => ({ ...p, details: undefined }));
          }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Your Name"
            value={reporterName}
            onChange={(e) => setReporterName(e.target.value)}
            placeholder="Optional"
          />
          <Input
            label="Email"
            type="email"
            value={reporterEmail}
            error={fieldErrors.email}
            onChange={(e) => {
              setReporterEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
            }}
            placeholder="Optional"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-ivory-100/10">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" size="sm" leftIcon={<Flag className="w-3.5 h-3.5" />}>
            Submit Report
          </Button>
        </div>
      </form>
    </Modal>
  );
};
