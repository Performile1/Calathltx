import type { PartnerOffer } from '../types/community';
import { CmsImageUpload } from './CmsImageUpload';
import { PartnerOfferImage } from './PartnerOfferImage';
export function PartnerOfferImageEditor({
  offer,
  onChange,
  onBusy,
}: {
  offer: PartnerOffer;
  onChange: (patch: Pick<PartnerOffer, 'imageUrl' | 'imageAlt'>) => void;
  onBusy: (busy: boolean) => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] p-3">
      <h3 className="font-semibold">Partner offer image</h3>
      <CmsImageUpload
        label="Upload partner offer image"
        onBusy={onBusy}
        onUploaded={(imageUrl) =>
          onChange({ imageUrl, imageAlt: offer.imageAlt || offer.title })
        }
      />
      <label className="block text-sm">
        Image URL (HTTPS, optional)
        <input
          className="experience-input"
          inputMode="url"
          maxLength={2000}
          value={offer.imageUrl ?? ''}
          onChange={(e) =>
            onChange({
              imageUrl: e.target.value,
              imageAlt: offer.imageAlt ?? '',
            })
          }
        />
      </label>
      <label className="block text-sm">
        Image alt text
        <input
          className="experience-input"
          maxLength={300}
          value={offer.imageAlt ?? ''}
          onChange={(e) =>
            onChange({
              imageUrl: offer.imageUrl ?? '',
              imageAlt: e.target.value,
            })
          }
        />
      </label>
      <PartnerOfferImage
        key={offer.imageUrl}
        url={offer.imageUrl}
        alt={offer.imageAlt || offer.title}
      />
      <button
        type="button"
        className="experience-button secondary"
        onClick={() => onChange({ imageUrl: '', imageAlt: '' })}
      >
        Remove image from offer
      </button>
      <p className="text-xs">
        Draft preview only. Uploading does not publish the offer. Save shared
        settings to publish; enabled/date rules still apply. Removing an image
        does not delete its Storage object. Use public product images only.
      </p>
    </div>
  );
}
