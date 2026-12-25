import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { getDistrict, listCountries, listDistricts, listStates } from '@/lib/api/geo';
import { Select } from '@/components/ui/Select';

export function DistrictAssignmentPicker({
  districtId,
  onChange,
  onGeoResolved,
}: {
  districtId: number | undefined;
  onChange: (districtId: number | undefined) => void;
  /** B3: fires with the best available fly-to point (district's own coords, else its state's) whenever the
   * selection resolves to one - null while nothing is resolved yet. Optional: callers that don't need the map
   * to fly (e.g. the edit form) can omit it. */
  onGeoResolved?: (point: { latitude: number; longitude: number } | null) => void;
}) {
  const { t } = useTranslation();
  const [countryId, setCountryId] = useState<number | undefined>();
  const [stateId, setStateId] = useState<number | undefined>();
  const [prefilled, setPrefilled] = useState(false);

  const { data: prefillDistrict } = useQuery({
    queryKey: ['geo', 'district-prefill', districtId],
    queryFn: () => getDistrict(districtId!),
    enabled: !!districtId && !prefilled,
  });
  useEffect(() => {
    if (prefillDistrict && !prefilled) {
      setCountryId(prefillDistrict.countryId);
      setStateId(prefillDistrict.stateId);
      setPrefilled(true);
    }
  }, [prefillDistrict, prefilled]);

  const { data: countries } = useQuery({ queryKey: ['geo', 'countries'], queryFn: listCountries });
  const { data: states } = useQuery({
    queryKey: ['geo', 'states', countryId],
    queryFn: () => listStates(countryId!),
    enabled: !!countryId,
  });
  const { data: districts } = useQuery({
    queryKey: ['geo', 'districts', stateId],
    queryFn: () => listDistricts({ stateId }),
    enabled: !!stateId,
  });

  // B3: resolve the best fly-to point as soon as a district is selected (its own coords, else its state's) and
  // report it upward; nothing resolved yet -> null, so the caller knows not to fly.
  useEffect(() => {
    if (!onGeoResolved) return;
    const selected = districts?.find((d) => d.id === districtId);
    if (!selected) {
      onGeoResolved(null);
      return;
    }
    const latitude = selected.latitude ?? selected.stateLatitude;
    const longitude = selected.longitude ?? selected.stateLongitude;
    onGeoResolved(latitude != null && longitude != null ? { latitude, longitude } : null);
  }, [districtId, districts, onGeoResolved]);

  return (
    <>
      <Select
        label={t('platformSchools.country')}
        required
        searchable
        value={countryId ?? ''}
        onChange={(e) => {
          const id = e.target.value ? Number(e.target.value) : undefined;
          setCountryId(id);
          setStateId(undefined);
          onChange(undefined);
        }}
      >
        <option value="">{t('platformSchools.selectCountry')}</option>
        {countries?.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      <Select
        label={t('platformSchools.state')}
        required
        searchable
        value={stateId ?? ''}
        disabled={!countryId}
        onChange={(e) => {
          const id = e.target.value ? Number(e.target.value) : undefined;
          setStateId(id);
          onChange(undefined);
        }}
      >
        <option value="">{t('platformSchools.selectState')}</option>
        {states?.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </Select>
      <Select
        label={t('platformSchools.district')}
        required
        searchable
        value={districtId ?? ''}
        disabled={!stateId}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
      >
        <option value="">{t('platformSchools.selectDistrict')}</option>
        {districts?.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </Select>
    </>
  );
}
