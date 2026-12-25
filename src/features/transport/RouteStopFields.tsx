import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { listRoutes } from '@/lib/api/routes';
import { distanceKm } from '@/lib/distance';
import { Select } from '@/components/ui/Select';
import type { GeoPoint } from '@/types/school';

export interface RouteStopChoice {
  routeId: string;
  stopId: string;
}

interface RouteStopFieldsProps {
  schoolId: number;
  value: RouteStopChoice;
  onChange: (value: RouteStopChoice) => void;
  /** The family's home; when known, stops show how far they are from it, nearest first. */
  home?: GeoPoint | null;
}

/** Pick a running route and one of its stops. */
export function RouteStopFields({ schoolId, value, onChange, home }: RouteStopFieldsProps) {
  const { t, i18n } = useTranslation();
  const { data: routes, isLoading, isError } = useQuery({ queryKey: ['routes', schoolId], queryFn: () => listRoutes(schoolId) });
  const usable = routes?.filter((r) => r.active && r.stops.length > 0) ?? [];
  const km = new Intl.NumberFormat(i18n.resolvedLanguage === 'hi' ? 'hi-IN' : 'en-IN', { maximumFractionDigits: 1 });
  const stops = (usable.find((r) => String(r.id) === value.routeId)?.stops ?? []).map((s) => ({
    ...s,
    km: home ? distanceKm(home, s.location) : null,
  }));
  if (home) stops.sort((a, b) => a.km! - b.km!);

  if (isError) return <p className="text-sm text-alert-700">{t('transportRequest.add.routesFailed')}</p>;
  if (!isLoading && usable.length === 0) {
    return (
      <p className="text-sm text-slate-700">
        {t('transportRequest.add.noRoutes')}{' '}
        <Link to="/school-admin/routes" className="font-semibold text-primary-text hover:underline">
          {t('transportRequest.add.goToRoutes')}
        </Link>
      </p>
    );
  }
  return (
    <>
      <Select
        className="w-full"
        label={t('transportRequest.add.route')}
        required
        disabled={isLoading}
        value={value.routeId}
        onChange={(e) => onChange({ routeId: e.target.value, stopId: '' })}
      >
        <option value="">{t('transportRequest.add.chooseRoute')}</option>
        {usable.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
      </Select>
      <Select
        className="w-full"
        label={t('transportRequest.add.stop')}
        required
        disabled={!value.routeId}
        value={value.stopId}
        onChange={(e) => onChange({ ...value, stopId: e.target.value })}
      >
        <option value="">{t('transportRequest.add.chooseStop')}</option>
        {stops.map((s) => (
          <option key={s.id} value={s.id}>
            {s.km === null ? s.label : t('transportRequest.chooseRoute.stopDistance', { stop: s.label, km: km.format(s.km) })}
          </option>
        ))}
      </Select>
    </>
  );
}
