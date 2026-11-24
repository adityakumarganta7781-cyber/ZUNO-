import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;

public class Main {

    private static final String DATA = """
        {
          "colleges": [
            {
              "name": "Andhra University",
              "city": "Visakhapatnam",
              "state": "Andhra Pradesh",
              "support": "Aa-Hub and associated incubation centers support startups across technology, pharma, food, and life sciences.",
              "tags": ["Multi-sector", "Research"],
              "url": "https://www.andhrauniversity.edu.in/"
            },
            {
              "name": "Indian Institute of Technology Tirupati",
              "city": "Tirupati",
              "state": "Andhra Pradesh",
              "support": "Its Institution Innovation Council lists pre-incubation support for student ideas and early-stage projects.",
              "tags": ["Deep tech", "Pre-incubation"],
              "url": "https://iittp.ac.in/iic/"
            },
            {
              "name": "SRM University–AP",
              "city": "Amaravati",
              "state": "Andhra Pradesh",
              "support": "Hatchlab is the university’s business incubator supporting startup development.",
              "tags": ["Incubator", "Technology"],
              "url": "https://www.linkedin.com/company/hatchlab-research-centre/"
            },
            {
              "name": "Vignan’s Foundation for Science, Technology & Research",
              "city": "Vadlamudi",
              "state": "Andhra Pradesh",
              "support": "Its incubator is listed for areas including agriculture, renewable energy, and biotechnology.",
              "tags": ["Agri-tech", "Biotech"],
              "url": "https://vignanbi.org/"
            },
            {
              "name": "Sri Padmavati Mahila Visvavidyalayam",
              "city": "Tirupati",
              "state": "Andhra Pradesh",
              "support": "The university lists incubators for technology, biotechnology, livelihoods, food processing, and innovation.",
              "tags": ["Women founders", "Multi-sector"],
              "url": "https://cets.apsche.ap.gov.in/RCET/RCETHomePages/AboutUs"
            },
            {
              "name": "KL Deemed to be University",
              "city": "Vaddeswaram",
              "state": "Andhra Pradesh",
              "support": "Consider for engineering and entrepreneurship programs; confirm current incubator access and eligibility with the university.",
              "tags": ["Engineering", "Entrepreneurship"],
              "url": "https://www.kluniversity.in/"
            },
            {
              "name": "National Institute of Technology Andhra Pradesh",
              "city": "Tadepalligudem",
              "state": "Andhra Pradesh",
              "support": "A technical institute to consider; contact the institute to confirm current student startup and incubation support.",
              "tags": ["Engineering", "Technology"],
              "url": "https://www.nitandhra.ac.in/"
            },
            {
              "name": "Koneru Lakshmaiah Education Foundation",
              "city": "Vaddeswaram",
              "state": "Andhra Pradesh",
              "support": "Offers innovation and entrepreneurship activities; check current incubator access and eligibility with the university.",
              "tags": ["Innovation", "Entrepreneurship"],
              "url": "https://www.kluniversity.in/"
            },
            {
              "name": "GITAM (Deemed to be University)",
              "city": "Visakhapatnam",
              "state": "Andhra Pradesh",
              "support": "Has entrepreneurship and innovation initiatives; check which current programs are open to students.",
              "tags": ["Innovation", "Entrepreneurship"],
              "url": "https://www.gitam.edu/"
            },
            {
              "name": "Jawaharlal Nehru Technological University Kakinada",
              "city": "Kakinada",
              "state": "Andhra Pradesh",
              "support": "A public technical university to consider; confirm current incubation facilities and startup support with the university.",
              "tags": ["Engineering", "Technology"],
              "url": "https://jntuk.edu.in/"
            },
            {
              "name": "International Institute of Information Technology Hyderabad",
              "city": "Hyderabad",
              "state": "Telangana",
              "support": "CIE supports deep-tech, med-tech, and social-tech startups through pre-incubation, mentoring, incubation, and accelerator programs.",
              "tags": ["Deep tech", "Med-tech", "Social tech"],
              "url": "https://cie.iiit.ac.in/about/"
            },
            {
              "name": "Indian Institute of Technology Hyderabad",
              "city": "Sangareddy",
              "state": "Telangana",
              "support": "iTIC offers pre-incubation, incubation, and accelerator programs, particularly for deep-tech startups.",
              "tags": ["Deep tech", "Accelerator"],
              "url": "https://itic.iith.ac.in/about-us"
            },
            {
              "name": "University of Hyderabad",
              "city": "Hyderabad",
              "state": "Telangana",
              "support": "ASPIRE incubators support life-sciences, pharmaceutical, and technology startups.",
              "tags": ["Life sciences", "Pharma"],
              "url": "https://uohyd.ac.in/technology-business-incubators-2/"
            },
            {
              "name": "Jawaharlal Nehru Technological University Hyderabad",
              "city": "Hyderabad",
              "state": "Telangana",
              "support": "J-Hub and JNTUH TBI support technology startups and affiliated institutions.",
              "tags": ["Technology", "Incubator"],
              "url": "https://jhub.ac.in/"
            },
            {
              "name": "National Institute of Technology Warangal",
              "city": "Warangal",
              "state": "Telangana",
              "support": "Its Centre for Innovation and Incubation supports startups.",
              "tags": ["Innovation", "Incubator"],
              "url": "https://startup.telangana.gov.in/other-incubators/"
            },
            {
              "name": "Osmania University",
              "city": "Hyderabad",
              "state": "Telangana",
              "support": "Its Technology Business Incubator offers pre-incubation and startup support.",
              "tags": ["Pre-incubation", "Technology"],
              "url": "https://otbi.in/programs/pre-incubation/"
            },
            {
              "name": "SR University",
              "city": "Warangal",
              "state": "Telangana",
              "support": "SRiX is its technology business incubator, supporting startups and the regional startup ecosystem.",
              "tags": ["Technology", "Incubator"],
              "url": "https://www.srix.in/"
            },
            {
              "name": "Institute of Public Enterprise",
              "city": "Hyderabad",
              "state": "Telangana",
              "support": "Consider for entrepreneurship and business-focused programs; confirm current startup support with the institute.",
              "tags": ["Business", "Entrepreneurship"],
              "url": "https://www.ipeindia.org/"
            },
            {
              "name": "Chaitanya Bharathi Institute of Technology",
              "city": "Hyderabad",
              "state": "Telangana",
              "support": "Its ACIC supports entrepreneurship and startup incubation.",
              "tags": ["Incubator", "Innovation"],
              "url": "https://startup.telangana.gov.in/other-incubators/"
            },
            {
              "name": "Vardhaman College of Engineering",
              "city": "Shamshabad",
              "state": "Telangana",
              "support": "Its research and innovation center supports startups in areas including deep tech, fintech, and agritech.",
              "tags": ["Deep tech", "Fintech", "Agritech"],
              "url": "https://startup.telangana.gov.in/other-incubators/"
            }
          ],
          "funders": [
            {
              "name": "Andhra Pradesh Innovation Society (APIS)",
              "type": "Government grant",
              "stage": "Idea to early stage",
              "location": "Andhra Pradesh",
              "support": "AP startup policy guidelines describe an initial grant up to ₹2 lakh and staged grants up to ₹15 lakh total, subject to APIS project approval, eligibility, and current rules.",
              "url": "https://apit.ap.gov.in/assets/files/2025ITC_36424_MS9_E.pdf",
              "source": "AP ITE&C · Incentive guidelines"
            },
            {
              "name": "T-Spark · Telangana Innovation Cell",
              "type": "Government grant",
              "stage": "Early and seed stage",
              "location": "Telangana",
              "support": "Grant support for selected startups, including prototype building, talent, R&D, and marketing. Mentoring and funding-readiness support may also be available; check open calls.",
              "url": "https://startup.telangana.gov.in/grants/",
              "source": "Startup Telangana · Grants"
            },
            {
              "name": "T-Fund",
              "type": "Co-investment fund",
              "stage": "Early stage",
              "location": "Telangana",
              "support": "Telangana fund initiative investing alongside established angels, angel networks, and venture capital firms. It uses equity or equity-linked instruments; review the official page for current process.",
              "url": "https://startup.telangana.gov.in/funding-incentives/",
              "source": "Startup Telangana · Funding & incentives"
            },
            {
              "name": "Startup India Seed Fund Scheme",
              "type": "Government seed funding",
              "stage": "DPIIT-recognized early-stage startups",
              "location": "India-wide; apply through participating incubators",
              "support": "Scheme support can include grants for proof of concept, prototype development, and trials, and investment for market entry or scaling. Check current calls and eligibility on the official site.",
              "url": "https://seedfund.startupindia.gov.in/faq",
              "source": "Startup India · SISFS"
            },
            {
              "name": "Endiya Partners",
              "type": "Venture capital",
              "stage": "Seed and pre-Series A",
              "location": "Hyderabad; invests across India",
              "support": "Early-stage investor in product startups, with focus areas including enterprise technology, industrial tech, healthcare, life sciences, and fintech.",
              "url": "https://www.endiya.com/",
              "source": "Endiya Partners"
            },
            {
              "name": "Hyderabad Angels",
              "type": "Angel network",
              "stage": "Early stage",
              "location": "Hyderabad; founders across India",
              "support": "Angel investor network. Startups can submit an application; shortlisted founders pitch to investors and undergo diligence.",
              "url": "https://hyderabadangels.in/startups/",
              "source": "Hyderabad Angels"
            },
            {
              "name": "SucSEED Venture Partners",
              "type": "Angel network / venture investor",
              "stage": "Growth stage and post-revenue",
              "location": "Hyderabad",
              "support": "Provides capital, mentoring, market connections, and founder support. Its stated focus includes post-revenue, technology-enabled startups.",
              "url": "https://www.sucseed.biz/",
              "source": "SucSEED Venture Partners"
            },
            {
              "name": "T-Hub",
              "type": "Incubator and investor connector",
              "stage": "Ideation to scale",
              "location": "Hyderabad; works with startups from other locations",
              "support": "Connects startups with angel investors and VCs, and facilitates access to government programs such as SISFS, T-Spark, and T-Fund. It describes its role as funding access and program support, rather than taking startup equity.",
              "url": "https://www.t-hub.co/startups",
              "source": "T-Hub · Startup support"
            }
          ],
          "resources": [
            {
              "title": "Startup India Learning Program",
              "category": "Learn",
              "kind": "Free online course",
              "description": "Lessons covering idea validation, business planning, finance, legal basics, pitching, and funding.",
              "url": "https://www.startupindia.gov.in/content/sih/en/learning-and-development_v2.html",
              "source": "Startup India · Government of India"
            },
            {
              "title": "Startup India Government Schemes",
              "category": "Funding",
              "kind": "Scheme directory",
              "description": "Browse central government schemes and review their objectives, eligibility, benefits, and application details.",
              "url": "https://www.startupindia.gov.in/content/sih/en/government-schemes.html",
              "source": "Startup India · Government of India"
            },
            {
              "title": "Andhra Pradesh Innovation & Startup Policy",
              "category": "AP & Telangana",
              "kind": "State policy",
              "description": "Read AP’s current startup policy, focus areas, and state support details.",
              "url": "https://www.startupindia.gov.in/content/sih/en/state-startup-policies/Andhra-Pradesh-state-policy.html",
              "source": "Startup India · Andhra Pradesh"
            },
            {
              "title": "Startup Telangana: Funding & Grants",
              "category": "AP & Telangana",
              "kind": "State support",
              "description": "Explore T-Fund, T-Spark, and other funding or incentive information. Check current calls and eligibility.",
              "url": "https://startup.telangana.gov.in/funding-incentives/",
              "source": "Startup Telangana"
            },
            {
              "title": "Startup Telangana: Incubator Directory",
              "category": "AP & Telangana",
              "kind": "Incubator directory",
              "description": "Find incubators and startup support organizations in Telangana.",
              "url": "https://startup.telangana.gov.in/incubators/",
              "source": "Startup Telangana"
            },
            {
              "title": "DPIIT Startup Recognition",
              "category": "Legal & IP",
              "kind": "Recognition guide",
              "description": "Review current eligibility and apply through the National Single Window System.",
              "url": "https://www.startupindia.gov.in/content/sih/en/startupgov/startup_recognition_page.html",
              "source": "Startup India · DPIIT"
            },
            {
              "title": "Startup Intellectual Property Protection",
              "category": "Legal & IP",
              "kind": "IP support",
              "description": "Information about IP support for eligible startups, including patents, trademarks, and designs.",
              "url": "https://ipindia.gov.in/page-content/startups-intellectual-property-protection-sipp",
              "source": "IP India"
            }
          ]
        }
        """;

    public static void main(String[] args) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 8080), 0);
        server.createContext("/api/", Main::handleApi);
        server.start();
        System.out.println("Java startup data API running at http://127.0.0.1:8080");
    }

    private static void handleApi(HttpExchange exchange) throws IOException {
        if (!"GET".equals(exchange.getRequestMethod())) {
            send(exchange, 405, "{\"error\":\"Method not allowed\"}");
            return;
        }

        String route = exchange.getRequestURI().getPath();

        if ("/api/health".equals(route)) {
            send(exchange, 200, "{\"status\":\"ok\"}");
            return;
        }

        String field;
        switch (route) {
            case "/api/colleges":
                field = "colleges";
                break;
            case "/api/funders":
                field = "funders";
                break;
            case "/api/resources":
                field = "resources";
                break;
            default:
                send(exchange, 404, "{\"error\":\"API endpoint not found\"}");
                return;
        }

        String items = arrayForField(field);
        send(exchange, 200,
                "{\"total\":" + countObjects(items) + ",\"" + field + "\":" + items + "}");
    }

    private static String arrayForField(String field) {
        String marker = "\"" + field + "\"";
        int fieldIndex = DATA.indexOf(marker);
        if (fieldIndex < 0) {
            throw new IllegalStateException("Missing data field: " + field);
        }

        int start = DATA.indexOf('[', fieldIndex + marker.length());
        if (start < 0) {
            throw new IllegalStateException("Missing array for field: " + field);
        }

        boolean inString = false;
        boolean escaped = false;
        int depth = 0;

        for (int i = start; i < DATA.length(); i++) {
            char c = DATA.charAt(i);
            if (inString) {
                if (escaped) {
                    escaped = false;
                } else if (c == '\\') {
                    escaped = true;
                } else if (c == '"') {
                    inString = false;
                }
            } else if (c == '"') {
                inString = true;
            } else if (c == '[') {
                depth++;
            } else if (c == ']' && --depth == 0) {
                return DATA.substring(start, i + 1);
            }
        }

        throw new IllegalStateException("Unclosed array for field: " + field);
    }

    private static int countObjects(String array) {
        boolean inString = false;
        boolean escaped = false;
        int objectDepth = 0;
        int count = 0;

        for (int i = 0; i < array.length(); i++) {
            char c = array.charAt(i);
            if (inString) {
                if (escaped) {
                    escaped = false;
                } else if (c == '\\') {
                    escaped = true;
                } else if (c == '"') {
                    inString = false;
                }
            } else if (c == '"') {
                inString = true;
            } else if (c == '{') {
                if (objectDepth == 0) {
                    count++;
                }
                objectDepth++;
            } else if (c == '}') {
                objectDepth--;
            }
        }

        return count;
    }

    private static void send(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.sendResponseHeaders(status, bytes.length);
        try (var output = exchange.getResponseBody()) {
            output.write(bytes);
        }
    }
}