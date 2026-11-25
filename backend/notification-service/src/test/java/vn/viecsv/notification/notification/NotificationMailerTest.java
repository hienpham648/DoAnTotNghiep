package vn.viecsv.notification.notification;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import vn.viecsv.notification.mail.EmailSender;
import vn.viecsv.notification.user.User;
import vn.viecsv.notification.user.UserRepository;
import vn.viecsv.notification.user.UserRole;

/** Loại thông báo nào được gửi email: xem hồ sơ thì không, nhận hồ sơ và khóa tài khoản thì có. */
class NotificationMailerTest {

    private static final long USER = 7L;

    private EmailSender sender;
    private EmailSettingRepository settings;
    private NotificationMailer mailer;

    @BeforeEach
    void setUp() {
        sender = mock(EmailSender.class);
        settings = mock(EmailSettingRepository.class);
        UserRepository users = mock(UserRepository.class);
        when(users.findById(USER)).thenReturn(Optional.of(new User(USER, "sv@example.com", UserRole.student, Instant.now())));
        when(settings.findById(USER)).thenReturn(Optional.empty());
        mailer = new NotificationMailer(sender, users, settings, "https://viecsv.example");
    }

    private void send(String type) {
        mailer.mail(USER, type, "Tiêu đề", "Nội dung", null, Instant.now());
    }

    @Test
    void nhaTuyenDungXemHoSoThiKhongGuiEmail() {
        send("candidate_viewed");
        send("application_viewed");
        verify(sender, never()).send(anyString(), anyString(), anyString(), anyString());
    }

    @Test
    void hoSoBiTuChoiThiGuiEmail() {
        send("application_rejected");
        verify(sender).send(eq("sv@example.com"), eq("Tiêu đề"), anyString(), anyString());
    }

    @Test
    void cacThongBaoQuanTrongKhacDeuGuiEmail() {
        send("job_invited");
        send("account_unlocked");
        send("work_confirmed");
        send("work_done");
        verify(sender, org.mockito.Mockito.times(4)).send(eq("sv@example.com"), eq("Tiêu đề"), anyString(), anyString());
    }

    @Test
    void emailCoNutMoViecSVTroVeDungTrang() {
        mailer.mail(USER, "application_accepted", "Tiêu đề", "Nội dung", "/student/applications", Instant.now());
        org.mockito.ArgumentCaptor<String> html = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(sender).send(eq("sv@example.com"), eq("Tiêu đề"), html.capture(), anyString());
        // Liên kết https của web: điện thoại đã cài app thì mở thẳng app, chưa cài thì mở trình duyệt
        org.junit.jupiter.api.Assertions.assertTrue(html.getValue().contains("href=\"https://viecsv.example/student/applications\""));
        org.junit.jupiter.api.Assertions.assertTrue(html.getValue().contains("Mở ViệcSV"));
    }

    @Test
    void duocNhanThiGuiEmail() {
        send("application_accepted");
        verify(sender).send(eq("sv@example.com"), eq("Tiêu đề"), anyString(), anyString());
    }

    @Test
    void biKhoaThiGuiEmailKemTieuDe() {
        send("account_locked");
        verify(sender).send(eq("sv@example.com"), eq("Tiêu đề"), anyString(), anyString());
    }

    @Test
    void daTatEmailThiVanBaoKhiBiKhoaNhungKhongBaoCacLoaiKhac() {
        when(settings.findById(USER)).thenReturn(Optional.of(new EmailSetting(USER, false, Instant.now())));
        send("application_accepted");
        send("account_unlocked");
        verify(sender, never()).send(anyString(), anyString(), anyString(), anyString());

        send("account_locked");
        verify(sender).send(eq("sv@example.com"), any(), anyString(), anyString());
    }

    @Test
    void suKienCuPhatLaiKhongGuiEmail() {
        mailer.mail(USER, "account_locked", "Tiêu đề", "Nội dung", null, Instant.now().minusSeconds(3600));
        verify(sender, never()).send(anyString(), anyString(), anyString(), anyString());
    }
}
