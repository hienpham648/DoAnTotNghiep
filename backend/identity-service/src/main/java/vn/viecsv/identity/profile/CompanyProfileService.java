package vn.viecsv.identity.profile;

import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.identity.events.IdentityEvents;
import vn.viecsv.identity.profile.ProfileDtos.CompanyProfile;
import vn.viecsv.identity.profile.ProfileDtos.CompanyProfileUpdate;
import vn.viecsv.identity.user.Cities;
import vn.viecsv.identity.user.Company;
import vn.viecsv.identity.user.CompanyRepository;
import vn.viecsv.identity.user.UserRepository;

/**
 * Hồ sơ doanh nghiệp (UC17). Mỗi lần hồ sơ thay đổi thì phát sự kiện để các dịch vụ khác cập nhật bản sao
 * (tên công ty, trạng thái xác minh hiện trên tin tuyển dụng do recruitment-service quản lý).
 */
@Service
public class CompanyProfileService {

    private final CompanyRepository companies;
    private final UserRepository users;
    private final Cities cities;
    private final IdentityEvents events;

    public CompanyProfileService(CompanyRepository companies, UserRepository users, Cities cities,
                                 IdentityEvents events) {
        this.companies = companies;
        this.users = users;
        this.cities = cities;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public CompanyProfile profile(Long companyId) {
        return toProfile(company(companyId));
    }

    @Transactional
    public CompanyProfile updateProfile(Long companyId, CompanyProfileUpdate req) {
        Company c = company(companyId);
        String taxCode = trimToNull(req.taxCode());
        if (taxCode != null && companies.existsByTaxCodeAndUserIdNot(taxCode, companyId)) {
            throw new ApiException(HttpStatus.CONFLICT, "Mã số thuế này đã được doanh nghiệp khác sử dụng.");
        }
        c.updateProfile(req.companyName().trim(), taxCode, trimToNull(req.industry()), trimToNull(req.companySize()),
                trimToNull(req.contactName()), lowerOrNull(req.contactEmail()), trimToNull(req.phone()),
                trimToNull(req.website()), trimToNull(req.address()), cities.optional(req.city()),
                trimToNull(req.description()));
        users.findById(companyId).ifPresent(events::accountChanged);
        return toProfile(c);
    }

    private CompanyProfile toProfile(Company c) {
        String accountEmail = users.findById(c.getUserId()).map(u -> u.getEmail()).orElse(null);
        return new CompanyProfile(c.getCompanyName(), accountEmail, c.getTaxCode(), c.getIndustry(),
                c.getCompanySize(), c.getContactName(), c.getContactEmail(), c.getPhone(), c.getWebsite(),
                c.getAddress(), c.getCity(), c.getDescription(), c.getVerificationStatus().name(),
                c.getRejectReason());
    }

    private Company company(Long companyId) {
        return companies.findById(companyId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ nhà tuyển dụng."));
    }

    private static String trimToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String lowerOrNull(String s) {
        String t = trimToNull(s);
        return t == null ? null : t.toLowerCase(Locale.ROOT);
    }
}
