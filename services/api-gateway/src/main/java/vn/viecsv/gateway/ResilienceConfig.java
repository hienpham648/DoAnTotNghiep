package vn.viecsv.gateway;

import io.github.resilience4j.circuitbreaker.CircuitBreakerConfig;
import io.github.resilience4j.timelimiter.TimeLimiterConfig;
import java.net.InetSocketAddress;
import java.time.Duration;
import org.springframework.cloud.circuitbreaker.resilience4j.ReactiveResilience4JCircuitBreakerFactory;
import org.springframework.cloud.circuitbreaker.resilience4j.Resilience4JConfigBuilder;
import org.springframework.cloud.client.circuitbreaker.Customizer;
import org.springframework.cloud.gateway.filter.ratelimit.KeyResolver;
import org.springframework.cloud.gateway.support.NotFoundException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * Hai cơ chế bảo vệ hệ thống tại cổng vào:
 * - Giới hạn số yêu cầu (đếm bằng Redis): mỗi người dùng hoặc mỗi địa chỉ IP chỉ được gọi một số lần mỗi giây,
 *   vượt quá thì nhận lỗi 429.
 * - Ngắt mạch: dịch vụ phía sau lỗi hoặc quá chậm liên tục thì ngừng gọi một lúc và trả lời ngay
 *   "hệ thống đang bận", không để yêu cầu dồn ứ.
 */
@Configuration
public class ResilienceConfig {

    /** Khóa đếm cho các API thông thường: theo người dùng nếu đã đăng nhập, ngược lại theo địa chỉ IP. */
    @Bean
    @Primary
    public KeyResolver clientKeyResolver() {
        return exchange -> exchange.getPrincipal()
                .map(p -> "user:" + p.getName())
                .switchIfEmpty(Mono.fromSupplier(() -> "ip:" + clientIp(exchange)));
    }

    /**
     * Khóa đếm riêng cho các API nhạy cảm (đăng nhập, đăng ký, gửi mã OTP): luôn theo địa chỉ IP,
     * tách khỏi bộ đếm thông thường để đặt mức giới hạn chặt hơn.
     */
    @Bean
    public KeyResolver authKeyResolver() {
        return exchange -> Mono.just("auth:" + clientIp(exchange));
    }

    private static String clientIp(ServerWebExchange exchange) {
        InetSocketAddress address = exchange.getRequest().getRemoteAddress();
        return address == null || address.getAddress() == null ? "unknown" : address.getAddress().getHostAddress();
    }

    /**
     * Ngắt mạch: trong 20 lời gọi gần nhất mà từ 50% trở lên bị lỗi thì "mở mạch" 10 giây
     * (trả lời ngay, không gọi dịch vụ), sau đó cho thử lại 3 lời gọi. Mỗi lời gọi chờ tối đa 15 giây.
     * Dịch vụ chưa có bản nào đăng ký với Eureka (đang khởi động) thì vẫn trả "hệ thống đang bận" ngay,
     * nhưng không tính là lỗi: nếu tính, mạch bị mở suốt lúc khởi động và còn đóng chậm sau khi dịch vụ đã lên.
     */
    @Bean
    public Customizer<ReactiveResilience4JCircuitBreakerFactory> circuitBreakerDefaults() {
        return factory -> factory.configureDefault(id -> new Resilience4JConfigBuilder(id)
                .circuitBreakerConfig(CircuitBreakerConfig.custom()
                        .slidingWindowSize(20)
                        .minimumNumberOfCalls(10)
                        .failureRateThreshold(50)
                        .waitDurationInOpenState(Duration.ofSeconds(10))
                        .permittedNumberOfCallsInHalfOpenState(3)
                        .ignoreExceptions(NotFoundException.class)
                        .build())
                .timeLimiterConfig(TimeLimiterConfig.custom().timeoutDuration(Duration.ofSeconds(15)).build())
                .build());
    }
}
