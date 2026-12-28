package com.school.erp.cms;

import com.school.erp.academic.AcademicService;
import com.school.erp.academic.SchoolClass;
import com.school.erp.common.ApiResponse;
import com.school.erp.common.AppConstants;
import com.school.erp.events.SchoolEvent;
import com.school.erp.events.SchoolEventRepository;
import com.school.erp.school.School;
import com.school.erp.school.SchoolService;
import com.school.erp.tour.VirtualTourService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/public/assistant")
public class CampusAssistantController {

    private final SchoolService schoolService;
    private final AcademicService academicService;
    private final VirtualTourService tourService;
    private final SchoolEventRepository eventRepository;

    public CampusAssistantController(SchoolService schoolService,
                                     AcademicService academicService,
                                     VirtualTourService tourService,
                                     SchoolEventRepository eventRepository) {
        this.schoolService = schoolService;
        this.academicService = academicService;
        this.tourService = tourService;
        this.eventRepository = eventRepository;
    }

    @PostMapping("/ask")
    public ApiResponse<AssistantReplyDto> ask(@RequestBody AssistantQueryDto req) {
        UUID schoolId = AppConstants.DEFAULT_SCHOOL_ID;
        School school = schoolService.getSchoolProfile(schoolId);
        String lang = req.language() == null ? "en" : req.language().trim().toLowerCase(Locale.ROOT);
        String q = req.message() == null ? "" : req.message().trim().toLowerCase(Locale.ROOT);

        List<ActionLinkDto> actions = new ArrayList<>();
        String reply;

        if (containsAny(q, "admission", "apply", "enroll", "track", "form", "प्रवेश", "अर्ज", "आवेदन", "दाखिला")) {
            List<SchoolClass> classes = academicService.listClasses(schoolId);
            String classNames = classes.stream().map(SchoolClass::getName).limit(6).reduce((a, b) -> a + ", " + b).orElse("K-12 Classes");
            if ("mr".equals(lang)) {
                reply = school.getName() + " मध्ये प्रवेश (" + classNames + ") ऑनलाइन अर्जाद्वारे सुरू आहेत. तुम्ही ऑनलाइन अर्ज भरू शकता किंवा अर्जाची स्थिती तपासू शकता.";
                actions.add(new ActionLinkDto("ऑनलाइन अर्ज भरा", "/admissions/apply"));
                actions.add(new ActionLinkDto("अर्ज स्थिती पहा", "/admissions/track"));
            } else if ("hi".equals(lang)) {
                reply = school.getName() + " में प्रवेश (" + classNames + ") ऑनलाइन आवेदन के माध्यम से खुले हैं। आप ऑनलाइन फॉर्म भर सकते हैं या आवेदन की स्थिति ट्रैक कर सकते हैं।";
                actions.add(new ActionLinkDto("ऑनलाइन आवेदन करें", "/admissions/apply"));
                actions.add(new ActionLinkDto("आवेदन ट्रैक करें", "/admissions/track"));
            } else {
                reply = "Admissions at " + school.getName() + " (" + classNames + ") are open online. You can submit an online application, review document requirements, or track an existing application.";
                actions.add(new ActionLinkDto("Apply Online", "/admissions/apply"));
                actions.add(new ActionLinkDto("Track Application", "/admissions/track"));
            }
        } else if (containsAny(q, "fee", "tuition", "cost", "scholarship", "payment", "शुल्क", "फी", "फीस", "शिष्यवृत्ती", "छात्रवृत्ति")) {
            if ("mr".equals(lang)) {
                reply = "शैक्षणिक सत्रानुसार फी रचना (Primary, Middle, Senior Wing), शिष्यवृत्ती आणि ऑनलाइन पेमेंटची माहिती 'Fee Information' विभागात उपलब्ध आहे.";
                actions.add(new ActionLinkDto("फी माहिती पहा", "/admissions/fees"));
                actions.add(new ActionLinkDto("शिष्यवृत्ती पहा", "/admissions/scholarships"));
            } else if ("hi".equals(lang)) {
                reply = "सत्र के अनुसार शुल्क विवरण (Primary, Middle, Senior Wing), छात्रवृत्ति और भुगतान जानकारी 'Fee Information' पृष्ठ पर उपलब्ध है।";
                actions.add(new ActionLinkDto("शुल्क विवरण देखें", "/admissions/fees"));
                actions.add(new ActionLinkDto("छात्रवृत्ति देखें", "/admissions/scholarships"));
            } else {
                reply = "Detailed wing-wise fee schedules, billing cycles, and scholarship details are published on our Fee Information and Scholarships pages.";
                actions.add(new ActionLinkDto("Fee Information", "/admissions/fees"));
                actions.add(new ActionLinkDto("Scholarships", "/admissions/scholarships"));
            }
        } else if (containsAny(q, "lab", "library", "sport", "canteen", "tour", "campus", "room", "facility", "प्रयोगशाळा", "ग्रंथालय", "पुस्तकालय", "कॅम्पस", "परिसर")) {
            List<VirtualTourService.TourLocationDto> locs = tourService.listPublicLocations();
            String roomList = locs.stream().map(VirtualTourService.TourLocationDto::name).limit(6).reduce((a, b) -> a + ", " + b).orElse("Classrooms, Labs & Library");
            if ("mr".equals(lang)) {
                reply = "आमच्या व्हर्च्युअल कॅम्पस टूरमध्ये " + locs.size() + " ठिकाणे आहेत: " + roomList + " इ. तुम्ही मुख्य पानावरील हॉटस्पॉट्स वापरून प्रत्येक ठिकाण पाहू शकता.";
                actions.add(new ActionLinkDto("कॅम्पस सुविधा पहा", "/campus"));
                actions.add(new ActionLinkDto("प्रयोगशाळा पहा", "/campus/laboratories"));
            } else if ("hi".equals(lang)) {
                reply = "हमारे वर्चुअल कैंपस टूर में " + locs.size() + " स्थान शामिल हैं: " + roomList + " आदि। आप मुख्य पृष्ठ पर हॉटस्पॉट द्वारा सभी कमरे देख सकते हैं।";
                actions.add(new ActionLinkDto("परिसर सुविधाएँ देखें", "/campus"));
                actions.add(new ActionLinkDto("प्रयोगशालाएँ देखें", "/campus/laboratories"));
            } else {
                reply = "Our Virtual Campus Walkthrough showcases " + locs.size() + " stops including " + roomList + " and more. Click any hotspot or room pill in the tour stage to inspect facilities.";
                actions.add(new ActionLinkDto("Campus & Facilities", "/campus"));
                actions.add(new ActionLinkDto("Laboratories", "/campus/laboratories"));
            }
        } else if (containsAny(q, "event", "calendar", "holiday", "news", "कार्यक्रम", "बातम्या", "समाचार")) {
            List<SchoolEvent> events = eventRepository.findBySchoolIdAndPublicEventTrueOrderByStartDatetimeAsc(schoolId);
            String nextEv = events.isEmpty() ? "" : events.get(0).getTitle();
            if ("mr".equals(lang)) {
                reply = (nextEv.isEmpty() ? "आगामी शाळा कार्यक्रम आणि परिपत्रके" : "पुढील कार्यक्रम: " + nextEv + ". सर्व कार्यक्रम व वेळापत्रक") + " Events व Calendar पृष्ठावर उपलब्ध आहेत.";
                actions.add(new ActionLinkDto("कार्यक्रम पहा", "/events"));
                actions.add(new ActionLinkDto("कॅलेंडर पहा", "/calendar"));
            } else if ("hi".equals(lang)) {
                reply = (nextEv.isEmpty() ? "आगामी विद्यालय कार्यक्रम और सूचनाएँ" : "आगामी कार्यक्रम: " + nextEv + "। सभी कार्यक्रम") + " Events और Calendar पृष्ठ पर उपलब्ध हैं।";
                actions.add(new ActionLinkDto("कार्यक्रम देखें", "/events"));
                actions.add(new ActionLinkDto("शैक्षणिक कैलेंडर", "/calendar"));
            } else {
                reply = (nextEv.isEmpty() ? "Upcoming campus events and academic dates" : "Next upcoming event: " + nextEv + ". Full schedules") + " are available on our Events and Academic Calendar pages.";
                actions.add(new ActionLinkDto("View Events", "/events"));
                actions.add(new ActionLinkDto("Academic Calendar", "/calendar"));
            }
        } else if (containsAny(q, "contact", "address", "phone", "email", "office", "visit", "संपर्क", "पत्ता", "पता", "फोन")) {
            if ("mr".equals(lang)) {
                reply = school.getName() + " संपर्क — पत्ता: " + safe(school.getAddress()) + " | फोन: " + safe(school.getPhone()) + " | ईमेल: " + safe(school.getEmail());
                actions.add(new ActionLinkDto("संपर्क पृष्ठ", "/contact"));
            } else if ("hi".equals(lang)) {
                reply = school.getName() + " संपर्क — पता: " + safe(school.getAddress()) + " | फोन: " + safe(school.getPhone()) + " | ईमेल: " + safe(school.getEmail());
                actions.add(new ActionLinkDto("संपर्क पृष्ठ", "/contact"));
            } else {
                reply = school.getName() + " Office — Address: " + safe(school.getAddress()) + " | Phone: " + safe(school.getPhone()) + " | Email: " + safe(school.getEmail());
                actions.add(new ActionLinkDto("Contact & Enquiry", "/contact"));
            }
        } else {
            if ("mr".equals(lang)) {
                reply = "नमस्कार! मी " + school.getName() + " AI सहाय्यक आहे. तुम्ही प्रवेश प्रक्रिया, फी, प्रयोगशाळा/कॅम्पस सुविधा, आगामी कार्यक्रम किंवा शाळेचा संपर्क विचारू शकता.";
                actions.add(new ActionLinkDto("प्रवेश अर्ज", "/admissions/apply"));
                actions.add(new ActionLinkDto("संपर्क करा", "/contact"));
            } else if ("hi".equals(lang)) {
                reply = "नमस्ते! मैं " + school.getName() + " का AI सहायक हूँ। आप प्रवेश प्रक्रिया, शुल्क, परिसर सुविधाएँ, आगामी कार्यक्रम या संपर्क विवरण पूछ सकते हैं।";
                actions.add(new ActionLinkDto("प्रवेश आवेदन", "/admissions/apply"));
                actions.add(new ActionLinkDto("संपर्क करें", "/contact"));
            } else {
                reply = "Hello! I am the " + school.getName() + " AI Assistant. Ask me about admissions, fees & scholarships, campus labs/library/sports, upcoming events, or office contact details.";
                actions.add(new ActionLinkDto("Apply Online", "/admissions/apply"));
                actions.add(new ActionLinkDto("Contact Office", "/contact"));
            }
        }

        return ApiResponse.ok(new AssistantReplyDto(reply, actions));
    }

    private boolean containsAny(String haystack, String... terms) {
        for (String term : terms) {
            if (haystack.contains(term)) return true;
        }
        return false;
    }

    private String safe(String val) {
        return val == null || val.isBlank() ? "Available at campus office" : val;
    }

    public record AssistantQueryDto(@NotBlank String message, String language, String currentPath) {}
    public record ActionLinkDto(String label, String route) {}
    public record AssistantReplyDto(String reply, List<ActionLinkDto> actions) {}
}
