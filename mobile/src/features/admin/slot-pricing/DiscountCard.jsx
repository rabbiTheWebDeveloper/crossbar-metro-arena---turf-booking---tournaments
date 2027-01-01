import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Percent } from 'lucide-react-native';
import { AppText, Card, DateField, Input, Label, Mono, Notice, Row, Segmented, Select, ToggleRow } from '@/components/ui';
import { colors, fonts, spacing } from '@/theme';
import { formatTime12, todayDhakaIso } from '@/lib/dateUtils';
import { formatMoney } from '@/lib/format';
import { discountAmount, discountRule, discountSummary } from '@/lib/pricing';

const MODES = [{ value: 'common', label: 'Common' }, { value: 'slot', label: 'Slot-wise' }];
const TYPES = [{ value: 'percent', label: '%' }, { value: 'flat', label: '৳' }];
const decimals = (text) => String(text || '').replace(/[^0-9.]/g, '');

/** Every half hour of the arena's day, 5:00 AM to 4:30 AM. */
const HALF_HOURS = Array.from({ length: 48 }, (_, i) => {
    const mins = (300 + i * 30) % 1440;
    return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
});
/** Options for a time field; a time set on the website that is not on the half hour stays selectable. */
const timeOptions = (current) => [
    { value: '', label: 'No limit' },
    ...(current && !HALF_HOURS.includes(current) ? [current, ...HALF_HOURS] : HALF_HOURS).map(t => ({ value: t, label: formatTime12(t) }))
];

function PriceChange({ label, price, rule }) {
    const off = discountAmount(Number(price) || 0, rule);
    return (
        <Row gap={6}>
            <AppText size="xs" tone="dim">{label}</AppText>
            {off > 0 ? <Mono size="xs" tone="muted" style={{ textDecorationLine: 'line-through' }}>{formatMoney(price)}</Mono> : null}
            <Mono size="xs" tone={off > 0 ? 'brand' : 'soft'} weight="700">{formatMoney(price - off)}</Mono>
        </Row>
    );
}

/**
 * Discount editor: the same discount the website's Slot Pricing page edits. Controlled by the screen,
 * which saves it together with the prices.
 *   slotPrices: the (possibly unsaved) price list, so the preview matches what will be saved
 */
export function DiscountCard({ discount, onChange, slotPrices }) {
    const set = (patch) => onChange({ ...discount, ...patch });
    const slotRule = (n) => discount.slots.find(s => Number(s.slotNumber) === Number(n)) || { slotNumber: n, type: 'percent', value: '' };
    const setSlot = (n, patch) => set({
        slots: [...discount.slots.filter(s => Number(s.slotNumber) !== Number(n)), { ...slotRule(n), ...patch }]
    });
    const bySlot = discount.mode === 'slot';
    const today = todayDhakaIso();
    const expired = discount.enabled && discount.endDate && discount.endDate < today;
    const summary = discountSummary({ discount, slotPrices }, today);

    return (
        <Card style={{ gap: spacing.md }}>
            <Row gap={8}>
                <Percent size={16} color={colors.brand} />
                <Label tone="default">Discount</Label>
            </Row>
            <ToggleRow
                label={discount.enabled ? 'Discount is on' : 'Discount is off'}
                description="Comes off the slot price on the website, in this app and at the desk. Existing bookings keep their price."
                value={discount.enabled}
                onValueChange={(v) => set({ enabled: !!v })}
            />
            <Segmented value={discount.mode} onChange={(mode) => set({ mode })} options={MODES} />
            <Input label="Name shown to customers" value={discount.label} placeholder="Discount" maxLength={40} onChangeText={(label) => set({ label })} />

            {bySlot ? null : (
                <Row align="flex-end">
                    <Input label="Discount" type="number" value={discount.value} onChangeText={(t) => set({ value: decimals(t) })} style={{ flex: 1 }} accessibilityLabel="Discount value" />
                    <Segmented value={discount.type} onChange={(type) => set({ type })} options={TYPES} style={{ flex: 1 }} />
                </Row>
            )}

            <DateField label="From match date" value={discount.startDate} onChange={(startDate) => set({ startDate })} placeholder="No limit" clearable />
            <DateField label="To match date (included)" value={discount.endDate} minDate={discount.startDate || undefined} onChange={(endDate) => set({ endDate })} placeholder="No limit" clearable />
            {bySlot ? null : (
                <Row align="flex-start">
                    <Select label="Kick-off from" value={discount.startTime} onChange={(startTime) => set({ startTime })} options={timeOptions(discount.startTime)} style={{ flex: 1 }} />
                    <Select label="Kick-off before" value={discount.endTime} onChange={(endTime) => set({ endTime })} options={timeOptions(discount.endTime)} style={{ flex: 1 }} />
                </Row>
            )}
            <AppText size="xs" tone="dim">Dates are the day of the match, not the day of booking.</AppText>

            {slotPrices.map(def => {
                // previewed even while switched off, so it can be checked before going live
                const rule = discountRule({ ...discount, enabled: true }, def);
                const own = slotRule(def.slotNumber);
                return (
                    <View key={def.slotNumber} style={styles.line}>
                        <Mono size="xs" weight="700">{def.displayTime}</Mono>
                        <Row wrap gap={spacing.md}>
                            <PriceChange label="Weekday" price={def.weekdayPrice} rule={rule} />
                            <PriceChange label="Weekend" price={def.weekendPrice} rule={rule} />
                        </Row>
                        {bySlot ? (
                            <Row>
                                <Input type="number" placeholder="0" value={own.value} onChangeText={(t) => setSlot(def.slotNumber, { value: decimals(t) })} style={{ flex: 1 }} inputStyle={{ fontFamily: fonts.mono }} accessibilityLabel={`Slot ${def.slotNumber} discount`} />
                                <Segmented value={own.type} onChange={(type) => setSlot(def.slotNumber, { type })} options={TYPES} style={{ flex: 1 }} />
                            </Row>
                        ) : null}
                    </View>
                );
            })}

            {expired ? <Notice type="warning" message="This discount has ended. Move the end date to run it again." /> : null}
            {summary ? <Notice type="success" title={`Customers will see: ${summary.label} · ${summary.headline}`} message={summary.detail} /> : null}
        </Card>
    );
}

const styles = StyleSheet.create({
    line: { gap: 6, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border }
});
