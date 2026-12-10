package vn.viecsv.payment.payment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.jdbc.core.JdbcTemplate;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.PaymentEvent;
import vn.viecsv.common.events.Topics;
import vn.viecsv.payment.payment.Payment.JobTier;
import vn.viecsv.payment.payment.Payment.PaymentStatus;
import vn.viecsv.payment.payment.PaymentDtos.PaymentInfo;
import vn.viecsv.payment.recruitment.RecruitmentClient;
import vn.viecsv.payment.recruitment.RecruitmentClient.JobBilling;
import vn.viecsv.payment.recruitment.RecruitmentClient.PassBilling;

/** Đã trả tiền mà bên nhận chưa ghi nhận (mất sự kiện): bấm Thanh toán lại thì phát lại, không thu tiền lần hai. */
class PaymentServiceTest {

    private static final long COMPANY = 5L;
    private static final long JOB = 11L;

    private PaymentRepository payments;
    private RecruitmentClient recruitment;
    private PaymentGateway gateway;
    private EventPublisher events;
    private PaymentService service;

    @BeforeEach
    void setUp() {
        payments = mock(PaymentRepository.class);
        recruitment = mock(RecruitmentClient.class);
        gateway = mock(PaymentGateway.class);
        events = mock(EventPublisher.class);
        service = new PaymentService(payments, recruitment, gateway, events, mock(JdbcTemplate.class),
                "https://viecsv.example");
    }

    private static Payment paidJobPayment(Instant paidAt) {
        Payment p = new Payment(JOB, "Phục vụ quán cà phê", COMPANY, "Quán A", JobTier.values()[0], 14_000, 1L,
                "VSV11", paidAt.plusSeconds(900), paidAt.minusSeconds(60));
        p.markPaid(paidAt);
        return p;
    }

    private static Payment paidPass(Instant paidAt) {
        Payment p = Payment.candidatePass(COMPANY, "Quán A", 10_000, 2L, "VSVHS5", paidAt.plusSeconds(900),
                paidAt.minusSeconds(60));
        p.markPaid(paidAt);
        return p;
    }

    private void jobStatus(String status) {
        when(recruitment.job(JOB)).thenReturn(new JobBilling(JOB, COMPANY, "Quán A", "Phục vụ quán cà phê",
                JobTier.values()[0].name(), 14_000, status, LocalDate.now().plusDays(7)));
    }

    private void neverCreatesNewCode() {
        verify(payments, never()).save(any());
        verify(gateway, never()).createLink(anyLong(), anyInt(), anyString(), anyString(), anyString(), any());
    }

    @Test
    void tinDaTraTienMaVanChoThanhToanThiPhatLaiSuKien() {
        jobStatus("awaiting_payment");
        Instant paidAt = Instant.now().minus(Duration.ofHours(2));
        when(payments.findByJobIdAndStatus(JOB, PaymentStatus.paid)).thenReturn(List.of(paidJobPayment(paidAt)));

        PaymentInfo info = service.start(COMPANY, JOB);

        assertEquals("paid", info.status());
        ArgumentCaptor<Object> event = ArgumentCaptor.forClass(Object.class);
        verify(events).publish(eq(Topics.PAYMENT_PAID), eq(String.valueOf(JOB)), event.capture());
        assertEquals(paidAt, ((PaymentEvent) event.getValue()).paidAt());
        neverCreatesNewCode();
    }

    @Test
    void goiXemHoSoDaTraMaChuaMoThiPhatLaiSuKien() {
        when(recruitment.candidatePass(COMPANY)).thenReturn(new PassBilling(COMPANY, "Quán A", true, 10_000, null));
        when(payments.findByCompanyIdAndKindAndStatus(COMPANY, Payment.Kind.candidate_pass, PaymentStatus.paid))
                .thenReturn(List.of(paidPass(Instant.now().minus(Duration.ofHours(2)))));

        PaymentInfo info = service.startCandidatePass(COMPANY);

        assertEquals("paid", info.status());
        verify(events).publish(eq(Topics.PAYMENT_PAID), eq("company-" + COMPANY), any());
        neverCreatesNewCode();
    }

    @Test
    void goiCuQua24GioThiDuocMuaGoiMoi() {
        when(recruitment.candidatePass(COMPANY)).thenReturn(new PassBilling(COMPANY, "Quán A", true, 10_000, null));
        when(payments.findByCompanyIdAndKindAndStatus(COMPANY, Payment.Kind.candidate_pass, PaymentStatus.paid))
                .thenReturn(List.of(paidPass(Instant.now().minus(Duration.ofHours(25)))));
        when(payments.save(any())).thenAnswer(call -> call.getArgument(0));
        when(gateway.createLink(anyLong(), anyInt(), anyString(), anyString(), anyString(), any()))
                .thenReturn(new PaymentGateway.Link("link", "url", "qr", "ten", "so"));

        service.startCandidatePass(COMPANY);

        verify(payments).save(any());
        verify(events, never()).publish(anyString(), anyString(), any());
    }
}
