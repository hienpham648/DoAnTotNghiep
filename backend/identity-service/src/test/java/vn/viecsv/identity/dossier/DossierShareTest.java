package vn.viecsv.identity.dossier;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import vn.viecsv.common.ApiException;

class DossierShareTest {

    private static final Instant NOW = Instant.parse("2026-11-27T03:00:00Z");

    private static DossierShare requested() {
        DossierShare s = new DossierShare(1L, 2L);
        s.request(Set.of("id", "resume"), NOW);
        return s;
    }

    @Test
    void yeuCauGiuThuTuCacPhan() {
        DossierShare s = requested();
        assertEquals("requested", s.effectiveStatus(NOW));
        assertEquals(List.of("resume", "id"), s.requested());
        assertEquals(List.of(), s.granted());
    }

    @Test
    void quyenXemHetHanSauBayNgay() {
        DossierShare s = requested();
        s.grant(Set.of("resume"), NOW);
        assertEquals("granted", s.effectiveStatus(NOW.plus(DossierShare.LENGTH).minusSeconds(1)));
        assertEquals("expired", s.effectiveStatus(NOW.plus(DossierShare.LENGTH)));
    }

    @Test
    void thuHoiLaHetQuyenNgay() {
        DossierShare s = requested();
        s.grant(Set.of("resume"), NOW);
        s.revoke(NOW.plusSeconds(60));
        assertEquals("revoked", s.effectiveStatus(NOW.plusSeconds(60)));
    }

    @Test
    void yeuCauMoiXoaDauVetLanTruoc() {
        DossierShare s = requested();
        s.grant(Set.of("resume"), NOW);
        s.viewed(NOW);
        s.request(Set.of("health"), NOW.plusSeconds(60));
        assertEquals(List.of(), s.granted());
        assertEquals(null, s.getViewedAt());
        assertEquals(null, s.getExpiresAt());
    }

    @Test
    void choXemThemGopPhanMoiVaTinhLaiThoiHan() {
        DossierShare s = requested();
        s.grant(Set.of("resume"), NOW);
        s.viewed(NOW);
        assertEquals(List.of("id"), s.pending());
        Instant later = NOW.plusSeconds(3 * 86_400);
        s.grantMore(Set.of("id"), later);
        assertEquals(List.of("resume", "id"), s.granted());
        assertEquals(List.of(), s.pending());
        assertEquals(later.plus(DossierShare.LENGTH), s.getExpiresAt());
        assertEquals(null, s.getViewedAt());
    }

    @Test
    void xinThemKhongDongToiPhanDangXem() {
        DossierShare s = requested();
        s.grant(Set.of("resume", "id"), NOW);
        s.requestMore(Set.of("health"), NOW.plusSeconds(60));
        assertEquals("granted", s.effectiveStatus(NOW.plusSeconds(60)));
        assertEquals(List.of("resume", "id"), s.granted());
        assertEquals(List.of("health"), s.pending());
        assertEquals(NOW.plus(DossierShare.LENGTH), s.getExpiresAt());
    }

    @Test
    void khongChiaSeThemThiBoPhanDangCho() {
        DossierShare s = requested();
        s.grant(Set.of("resume"), NOW);
        s.declineMore(NOW.plusSeconds(60));
        assertEquals("granted", s.effectiveStatus(NOW.plusSeconds(60)));
        assertEquals(List.of("resume"), s.requested());
        assertEquals(List.of(), s.pending());
    }

    @Test
    void chiNhanCacPhanHopLe() {
        assertThrows(ApiException.class, () -> DossierShareService.clean(List.of()));
        assertThrows(ApiException.class, () -> DossierShareService.clean(null));
        assertThrows(ApiException.class, () -> DossierShareService.clean(List.of("cv")));
        assertEquals(Set.of("id"), DossierShareService.clean(List.of("id", "id")));
    }

    @Test
    void moiLoaiGiayToThuocDungMotPhan() {
        assertEquals("degrees", DossierShareService.partOf("degree"));
        assertEquals("id", DossierShareService.partOf("id_front"));
        assertEquals("id", DossierShareService.partOf("id_back"));
        assertEquals("health", DossierShareService.partOf("health"));
    }
}
