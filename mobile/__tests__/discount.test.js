/** The admin discount editor: what is typed in the app is what reaches PUT /api/settings. */
const { fireEvent } = require('@testing-library/react-native');
const { bootApp, goTo, settle, visibleText } = require('./helpers/harness');

jest.setTimeout(900000);

const savedDiscount = (app) => {
    const call = app.fetchMock.mock.calls.filter(([url, init]) => /\/api\/settings/.test(String(url)) && init?.method === 'PUT').pop();
    return call ? JSON.parse(call[1].body).discount : null;
};
const save = async (app) => {
    await fireEvent.press(app.view.getByText('Save prices, discount & rules'));
    await settle();
};

test('admin edits a common and then a slot-wise discount', async () => {
    const app = await bootApp('admin');
    try {
        await goTo('/admin/slot-pricing');
        await fireEvent(app.view.getByLabelText('Discount is off'), 'valueChange', true);
        await fireEvent.changeText(app.view.getByLabelText('Discount value'), '20');
        await settle(10, 1);
        expect(visibleText(app.view)).toContain('20% off');
        await save(app);
        expect(savedDiscount(app)).toMatchObject({ enabled: true, mode: 'common', type: 'percent', value: '20' });

        // the mock server answers with its fixture (no discount), so the form starts clean again
        await fireEvent(app.view.getByLabelText('Discount is off'), 'valueChange', true);
        await fireEvent.press(app.view.getByText('Slot-wise'));
        await settle(10, 1);
        expect(app.view.queryByLabelText('Discount value')).toBeNull();
        await fireEvent.changeText(app.view.getByLabelText('Slot 9 discount'), '15');
        await save(app);
        expect(savedDiscount(app)).toMatchObject({ enabled: true, mode: 'slot', slots: [{ slotNumber: 9, type: 'percent', value: '15' }] });
        expect(app.errors).toEqual([]);
    } finally {
        app.restore();
    }
});
