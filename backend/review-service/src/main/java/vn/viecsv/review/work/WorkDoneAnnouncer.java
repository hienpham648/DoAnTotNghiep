package vn.viecsv.review.work;

import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.Topics;
import vn.viecsv.common.events.WorkDoneEvent;

/**
 * Báo cho recruitment-service biết một lần làm việc đã hoàn thành để đơn ứng tuyển hiện "Đã hoàn thành".
 * Hoàn thành khi cả hai bên bấm "Đã làm xong" (báo ngay lúc bên sau bấm), hoặc một bên bấm và bên kia quá hạn nên tự coi
 * như đã bấm (không ai bấm gì lúc đó nên bộ quét định kỳ báo). Mỗi lần làm việc chỉ báo một lần (done_announced_at).
 */
@Component
public class WorkDoneAnnouncer {

    private static final Logger log = LoggerFactory.getLogger(WorkDoneAnnouncer.class);

    private final WorkRepository works;
    private final EventPublisher publisher;

    public WorkDoneAnnouncer(WorkRepository works, EventPublisher publisher) {
        this.works = works;
        this.publisher = publisher;
    }

    /** Báo nếu lần làm việc đã hoàn thành mà chưa báo. Gọi trong transaction của thao tác "Đã làm xong". */
    public void announceIfDone(Work w, Instant now) {
        if (w.getDoneAnnouncedAt() != null || w.isNotWorked() || !w.isDone(now)) {
            return;
        }
        publisher.publish(Topics.REVIEW_WORK_DONE, String.valueOf(w.getSourceId()), new WorkDoneEvent(w.getSourceId(), w.doneAt()));
        w.markDoneAnnounced(now);
    }

    /** Quét các lần làm việc mới có một bên bấm: bên kia quá hạn thì cũng coi là hoàn thành. */
    @Scheduled(initialDelay = 60_000, fixedDelay = 300_000)
    @Transactional
    public void sweep() {
        Instant now = Instant.now();
        int count = 0;
        for (Work w : works.findUnannounced()) {
            if (w.getDoneAnnouncedAt() == null && !w.isNotWorked() && w.isDone(now)) {
                announceIfDone(w, now);
                count++;
            }
        }
        if (count > 0) {
            log.info("Đã báo {} lần làm việc hoàn thành do quá hạn tự xác nhận", count);
        }
    }
}
