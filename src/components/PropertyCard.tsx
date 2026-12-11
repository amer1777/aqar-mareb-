import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin } from 'lucide-react';
import {
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_MAP,
  TRANSACTION_LABELS,
} from '../constants/domain';
import { useApp } from '../contexts/AppContext';
import { formatArabicDate, formatNumberAr, formatYemeniRial } from '../lib/utils';
import type { PropertyListing } from '../types';

interface PropertyCardProps {
  property: PropertyListing;
}

export function PropertyCard({ property }: PropertyCardProps) {
  const { favoriteIds, toggleFavoriteProperty } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const isFav = favoriteIds.has(property.id);
  const typeMeta = PROPERTY_TYPE_MAP[property.propertyType];
  const coverSrc = property.coverImage || property.images[0] || '';

  return (
    <article className="group bg-white border border-[#E4DFD4] flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#B89352]">
      {/* Architectural Media Slot (4:3 uniform aspect ratio) */}
      <div className="relative aspect-[4/3] bg-[#F3EFE6] overflow-hidden">
        <Link to={`/property/${property.id}`} className="block w-full h-full">
          {coverSrc && !imgFailed ? (
            <img
              src={coverSrc}
              alt={property.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0D281D] to-[#1F4E3A] text-[#FAF8F3] p-6 text-center">
              <span className="font-display text-xl text-[#C9A86A] mb-1">عقار مأرب</span>
              <span className="text-xs text-[#D6D3C8]">{typeMeta?.label || 'عقار'}</span>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/65 via-black/25 to-transparent pointer-events-none" />
        </Link>

        {/* Minimal corner markers without candy pill stacks */}
        <div className="absolute top-3 right-3 flex items-center gap-2">
          <span className="px-2.5 py-1 bg-[#0D281D]/90 text-[#FAF8F3] text-xs font-medium tracking-wide">
            {TRANSACTION_LABELS[property.transactionType]}
          </span>
          {property.isFeatured && (
            <span className="px-2.5 py-1 bg-[#B89352] text-[#0D281D] text-xs font-semibold">
              عقار مميز
            </span>
          )}
        </div>

        {/* Favorite Button */}
        <button
          type="button"
          onClick={() => void toggleFavoriteProperty(property)}
          aria-label={isFav ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
          className={`absolute top-3 left-3 w-10 h-10 flex items-center justify-center transition-colors ${
            isFav
              ? 'bg-[#0D281D] text-[#C9A86A]'
              : 'bg-white/90 text-[#1E2220] hover:bg-[#0D281D] hover:text-[#FAF8F3]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
        </button>

        {/* Bottom Price Overlay */}
        <div className="absolute bottom-3 right-3 left-3 flex items-baseline justify-between gap-2 text-white pointer-events-none">
          <p className="text-lg font-bold tabular-nums tracking-tight">
            {formatYemeniRial(property.priceYemeniRial)}
          </p>
          {property.status !== 'available' && (
            <span className="text-xs font-medium text-[#F2E8D5]">
              {PROPERTY_STATUS_LABELS[property.status]}
            </span>
          )}
        </div>
      </div>

      {/* Card Body - Strict Zero-Pill Unboxed Typographic Metadata */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          {/* Quiet Metadata Kicker */}
          <div className="flex items-center flex-wrap gap-2 text-xs text-[#555D58]">
            <span className="font-medium text-[#0D281D]">{typeMeta?.label || property.propertyType}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatNumberAr(property.areaSqm)} م²</span>
            {typeMeta?.hasRooms && property.rooms > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatNumberAr(property.rooms)} غرف</span>
              </>
            )}
            {property.isNegotiable && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#8E6F36]">قابل للتفاوض</span>
              </>
            )}
          </div>

          <h3 className="font-display text-xl font-bold text-[#1E2220] leading-snug line-clamp-2 group-hover:text-[#0D281D] transition-colors">
            <Link to={`/property/${property.id}`}>{property.title}</Link>
          </h3>

          <p className="flex items-center gap-1.5 text-sm text-[#555D58]">
            <MapPin className="w-3.5 h-3.5 text-[#B89352] shrink-0" />
            <span className="truncate">
              {property.neighborhood}، {property.district}
              {property.governorate ? ` – ${property.governorate}` : ''}
            </span>
          </p>
        </div>

        <div className="pt-4 border-t border-[#F0ECE2] flex items-center justify-between gap-3">
          <span className="text-xs text-[#6B736E] tabular-nums">
            {formatArabicDate(property.createdAt)}
          </span>
          <Link
            to={`/property/${property.id}`}
            className="text-sm font-semibold text-[#0D281D] hover:text-[#B89352] transition-colors whitespace-nowrap"
          >
            مشاهدة التفاصيل ←
          </Link>
        </div>
      </div>
    </article>
  );
}
