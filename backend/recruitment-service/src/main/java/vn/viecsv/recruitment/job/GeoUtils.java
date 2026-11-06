package vn.viecsv.recruitment.job;

/**
 * Tính khoảng cách trên mặt đất giữa hai tọa độ (công thức Haversine).
 */
public final class GeoUtils {

    private static final double EARTH_RADIUS_KM = 6371.0;

    private GeoUtils() {
    }

    public static double distanceKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
    }

    /** Số độ vĩ tương ứng với một khoảng cách (1 độ vĩ ≈ 111 km). */
    public static double latDelta(double km) {
        return km / 111.0;
    }

    /** Số độ kinh tương ứng với một khoảng cách tại vĩ độ lat (càng xa xích đạo, 1 độ kinh càng ngắn). */
    public static double lngDelta(double km, double lat) {
        return km / (111.0 * Math.max(0.01, Math.cos(Math.toRadians(lat))));
    }
}
