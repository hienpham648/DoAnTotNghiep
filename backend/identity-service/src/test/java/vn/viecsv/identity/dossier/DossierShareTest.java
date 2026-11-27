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
