package vn.viecsv.recruitment.job;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;
import vn.viecsv.common.events.Topics;
import vn.viecsv.common.events.WorkDoneEvent;

/**
 * Nhận sự kiện review.work_done từ review-service: công việc của một đơn ứng tuyển đã hoàn thành thì đánh dấu đơn
 * để sinh viên và nhà tuyển dụng thấy "Đã hoàn thành". Nhận trùng thì bỏ qua (đơn đã đánh dấu rồi).
 */
@Component
public class WorkDoneConsumer {

    private static final Logger log = LoggerFactory.getLogger(WorkDoneConsumer.class);

    private final JsonMapper json;
    private final ApplicationRepository applications;

    public WorkDoneConsumer(JsonMapper json, ApplicationRepository applications) {
        this.json = json;
        this.applications = applications;
    }

    @KafkaListener(topics = Topics.REVIEW_WORK_DONE)
    @Transactional
    public void onWorkDone(String payload) {
        WorkDoneEvent e = json.readValue(payload, WorkDoneEvent.class);
        applications.findById(e.applicationId()).ifPresentOrElse(a -> {
            if (a.markCompleted(e.doneAt())) {
                log.info("Đơn {} đã hoàn thành công việc lúc {}", e.applicationId(), e.doneAt());
            }
        }, () -> log.warn("Nhận sự kiện hoàn thành cho đơn {} nhưng không tìm thấy đơn", e.applicationId()));
    }
}
