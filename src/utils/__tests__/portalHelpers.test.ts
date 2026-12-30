import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRouteUrl,
  getTabDocumentTitle,
  parseRouteFromLocation,
} from '../routing';
import {
  buildMailtoReplyHref,
  formatCurrency,
  messageStatusBadge,
  sampleStatusBadge,
} from '../../components/admin/adminTypes';

function mockLocation(pathname: string, search = '', hash = ''): Location {
  return { pathname, search, hash } as Location;
}

describe('routing helpers', () => {
  it('parses Indonesian and English route aliases accurately', () => {
    assert.equal(parseRouteFromLocation(mockLocation('/')).tab, 'beranda');
    assert.equal(parseRouteFromLocation(mockLocation('/profil')).tab, 'profil');
    assert.equal(parseRouteFromLocation(mockLocation('/profile')).tab, 'profil');
    assert.equal(parseRouteFromLocation(mockLocation('/layanan')).tab, 'layanan');
    assert.equal(parseRouteFromLocation(mockLocation('/services')).tab, 'layanan');
    assert.equal(parseRouteFromLocation(mockLocation('/news/')).tab, 'berita');
    assert.equal(parseRouteFromLocation(mockLocation('/admin')).tab, 'admin');
    assert.equal(parseRouteFromLocation(mockLocation('/unknown-path')).tab, 'beranda');
  });

  it('parses allowed sub-tabs and valid sample codes from query or hash', () => {
    const profil = parseRouteFromLocation(mockLocation('/profil', '?sub=akreditasi'));
    assert.equal(profil.tab, 'profil');
    assert.equal(profil.profilSubTab, 'akreditasi');

    const invalidSub = parseRouteFromLocation(mockLocation('/profil', '?sub=invalid'));
    assert.equal(invalidSub.profilSubTab, undefined);

    const pilt = parseRouteFromLocation(mockLocation('/pilt', '?kode=LMG-2026-REQ-1234'));
    assert.equal(pilt.tab, 'pilt');
    assert.equal(pilt.sampleCode, 'LMG-2026-REQ-1234');

    const unsafeKode = parseRouteFromLocation(mockLocation('/pilt', '?kode=<script>'));
    assert.equal(unsafeKode.sampleCode, undefined);

    const fromHash = parseRouteFromLocation(mockLocation('/', '', '#/publikasi?sub=SCOG'));
    assert.equal(fromHash.tab, 'publikasi');
    assert.equal(fromHash.pubJournal, 'SCOG');
  });

  it('builds canonical URLs and omits default sub-tabs', () => {
    assert.equal(buildRouteUrl('beranda'), '/');
    assert.equal(buildRouteUrl('profil', { subTab: 'sejarah' }), '/profil');
    assert.equal(buildRouteUrl('profil', { subTab: 'visimisi' }), '/profil?sub=visimisi');
    assert.equal(buildRouteUrl('layanan', { subTab: 'all' }), '/layanan');
    assert.equal(
      buildRouteUrl('pilt', { sampleCode: 'LMG-2026-001' }),
      '/pilt?kode=LMG-2026-001'
    );
  });

  it('generates localized document titles', () => {
    assert.match(getTabDocumentTitle('beranda', 'ID'), /^LEMIGAS/);
    assert.match(getTabDocumentTitle('tarif', 'ID'), /Kalkulator Tarif BLU/);
    assert.match(getTabDocumentTitle('tarif', 'EN'), /BLU Tariff Calculator/);
  });
});

describe('adminTypes helpers', () => {
  it('formats IDR currency properly', () => {
    assert.equal(formatCurrency(0), 'Rp 0');
    assert.equal(formatCurrency(850000), 'Rp 850.000');
  });

  it('builds safe mailto reply links and rejects invalid email addresses', () => {
    const valid = buildMailtoReplyHref(
      {
        id: '1',
        ticketCode: 'PPID-2026-1234',
        senderName: 'Budi Santoso',
        senderEmail: 'budi@example.com',
        messageBody: 'Mohon info jadwal uji BBM.',
        channel: 'Web Form',
        status: 'Baru',
        adminReply: 'Silakan kirim sampel ke gedung PILT.',
        submittedAt: '2026-12-30',
      },
      false
    );
    assert.ok(valid);
    assert.ok(valid.startsWith('mailto:budi%40example.com?'));
    assert.ok(valid.includes('PPID-2026-1234'));
    assert.ok(valid.includes('Silakan%20kirim%20sampel'));

    const invalid = buildMailtoReplyHref(
      {
        id: '2',
        senderName: 'Bad',
        senderEmail: 'not-an-email\nBcc:evil@example.com',
        messageBody: 'hi',
        channel: 'Web Form',
        status: 'Baru',
        submittedAt: '2026-12-30',
      },
      false
    );
    assert.equal(invalid, null);
  });

  it('returns non-empty badge classes for all statuses', () => {
    assert.match(sampleStatusBadge('Selesai'), /emerald/);
    assert.match(sampleStatusBadge('Pengujian'), /amber/);
    assert.match(messageStatusBadge('Baru'), /rose/);
    assert.match(messageStatusBadge('Diproses'), /amber/);
    assert.match(messageStatusBadge('Selesai'), /emerald/);
  });
});
