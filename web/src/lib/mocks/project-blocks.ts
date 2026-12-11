import {
  projectBlocksSchema,
  type ProjectBlock,
} from "@/features/projects/schemas";

/**
 * Complete renderable block set for exercising the public project-detail UI.
 *
 * `satisfies` catches contract drift during type checking while the schema parse
 * below also protects developers who import these fixtures at runtime.
 */
const RAW_MOCK_PROJECT_BLOCKS = [
  {
    id: "mock-overview",
    type: "PROJECT_OVERVIEW",
    data: {
      tagline: "Tổng quan quy hoạch",
      heading: "Di sản kiến trúc ven Hồ Tây với mật độ giới hạn",
      leadParagraph:
        "The Heritage West Lake được định vị là tổ hợp căn hộ hạng sang quy mô giới hạn tại Quảng An, ưu tiên sảnh thang máy riêng và tầm nhìn mặt nước không bị che chắn.",
      content:
        "Thay vì phát triển đại trà mật độ cao, dự án giới hạn số lượng căn hộ trên mỗi tầng để tối ưu sự yên tĩnh, lưu thông gió tự nhiên từ Hồ Tây và tỷ lệ thang máy phục vụ cư dân.\n\nCấu trúc tiện ích tách biệt hoàn toàn giữa khối đế thương mại, khu vực sảnh cư dân và tầng tiện ích trên cao nhằm kiểm soát tiếng ồn và an ninh đa lớp.",
      image:
        "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
      imageAlt: "Phối cảnh tổng quan The Heritage West Lake",
      keyFacts: [
        { label: "Chủ đầu tư (Mock)", value: "CapitaLand & Hiền Đức" },
        { label: "Tổng diện tích khu đất", value: "0,9 ha" },
        { label: "Mật độ xây dựng", value: "42%" },
        { label: "Quy mô tòa tháp", value: "25 tầng nổi · 4 tầng hầm" },
        { label: "Số lượng căn hộ", value: "173 căn giới hạn" },
        { label: "Hình thức sở hữu", value: "Lâu dài (Việt Nam) · 50 năm (Nước ngoài)" },
      ],
      highlights: [
        "100% căn hộ sở hữu sảnh thang máy riêng",
        "Bể bơi vô cực nước ấm trên tầng mái hướng Hồ Tây",
        "4 tầng hầm đỗ xe thông minh tỷ lệ >1 chỗ/căn",
        "Tiêu chuẩn bàn giao thiết bị châu Âu nhập khẩu",
      ],
    },
  },
  {
    id: "mock-location",
    type: "LOCATION",
    data: {
      tagline: "Tâm điểm thượng lưu",
      heading: "Vị thế uy phong, tầm nhìn vĩnh cửu",
      description:
        "Tọa lạc bên Hồ Tây, dự án sở hữu kết nối thuận tiện tới trung tâm thành phố, sân bay và hệ thống trường quốc tế.",
      mapConfig: {
        lat: 21.058,
        lng: 105.825,
        zoom: 14,
        style: "luxury-dark",
        address: "69 Xuân Diệu, Quảng An, Tây Hồ, Hà Nội",
      },
      poiGroups: [
        {
          groupName: "Giao thông và kết nối",
          items: [
            {
              name: "Sân bay Nội Bài",
              value: "25",
              unit: "min",
              coordinates: { lat: 21.213, lng: 105.804 },
              highlight: true,
            },
            {
              name: "Cầu Nhật Tân",
              value: "5",
              unit: "min",
              coordinates: { lat: 21.095, lng: 105.819 },
            },
          ],
        },
        {
          groupName: "Giáo dục",
          items: [
            {
              name: "UNIS Hanoi",
              value: "8",
              unit: "min",
              coordinates: { lat: 21.072, lng: 105.812 },
            },
          ],
        },
      ],
      highlights: [
        {
          title: "Tầm nhìn",
          content: "Trực diện Hồ Tây, không bị che chắn bởi công trình cao tầng.",
        },
        {
          title: "Kết nối",
          content: "Tiếp cận nhanh khu Ngoại giao đoàn và trung tâm Hoàn Kiếm.",
        },
      ],
    },
  },
  {
    id: "mock-facilities",
    type: "FACILITIES_GRID",
    data: {
      heading: "Hệ tiện ích dành riêng cho chủ nhân",
      subHeading:
        "Không gian sức khỏe, giải trí và kết nối cộng đồng được bố trí khép kín.",
      layout: "grid",
      items: [
        {
          id: "facility-pool",
          title: "Bể bơi vô cực Panorama",
          description:
            "Bể bơi nước ấm trên cao với tầm nhìn rộng hướng Hồ Tây.",
          image:
            "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?q=80&w=1600&auto=format&fit=crop",
          iconName: "Waves",
          category: "Sức khỏe",
        },
        {
          id: "facility-lounge",
          title: "Cigar & Wine Lounge",
          description:
            "Không gian tiếp khách riêng tư dành cho cư dân và đối tác.",
          image:
            "https://images.unsplash.com/photo-1510626176961-4b57d4fbad03?q=80&w=1600&auto=format&fit=crop",
          iconName: "GlassWater",
          category: "Giải trí",
        },
        {
          id: "facility-cinema",
          title: "Private Cinema",
          description:
            "Phòng chiếu riêng với hệ thống âm thanh và ghế ngồi cao cấp.",
          image:
            "https://images.unsplash.com/photo-1517604401157-538a9688394a?q=80&w=1600&auto=format&fit=crop",
          iconName: "Monitor",
          category: "Giải trí",
        },
        {
          id: "facility-garden",
          title: "Vườn thiền",
          description:
            "Khoảng xanh yên tĩnh giúp cư dân thư giãn và tái tạo năng lượng.",
          image:
            "https://images.unsplash.com/photo-1582103287241-2762adba6c36?q=80&w=1600&auto=format&fit=crop",
          iconName: "Trees",
          category: "Sức khỏe",
        },
        {
          id: "facility-gym",
          title: "Gym Center",
          description:
            "Khu luyện tập đầy đủ thiết bị cho cardio và sức mạnh.",
          image:
            "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1600&auto=format&fit=crop",
          iconName: "Dumbbell",
          category: "Sức khỏe",
        },
        {
          id: "facility-square",
          title: "Quảng trường ánh sáng",
          description:
            "Không gian tổ chức các hoạt động văn hóa và sự kiện cộng đồng.",
          image:
            "https://images.unsplash.com/photo-1496333036608-4f4461301d2f?q=80&w=1600&auto=format&fit=crop",
          iconName: "Sparkles",
          category: "Cộng đồng",
        },
      ],
    },
  },
  {
    id: "mock-gallery",
    type: "IMAGE_GALLERY",
    data: {
      heading: "Không gian sống giàu cảm xúc",
      subHeading:
        "Bộ ảnh mock có nhiều danh mục để kiểm tra bộ lọc và chế độ phóng to.",
      layout: "grid",
      aspectRatio: "video",
      images: [
        {
          id: "gallery-architecture-1",
          url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
          alt: "Mặt ngoài tòa nhà cao tầng hiện đại",
          caption: "Ngôn ngữ kiến trúc đương đại",
          category: "Kiến trúc",
        },
        {
          id: "gallery-interior-1",
          url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
          alt: "Phòng khách căn hộ cao cấp",
          caption: "Phòng khách đón ánh sáng tự nhiên",
          category: "Nội thất",
        },
        {
          id: "gallery-interior-2",
          url: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
          alt: "Không gian bếp tối giản",
          caption: "Vật liệu hoàn thiện tông màu ấm",
          category: "Nội thất",
        },
        {
          id: "gallery-lifestyle-1",
          url: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1600&auto=format&fit=crop",
          alt: "Không gian sân vườn và hồ bơi",
          caption: "Khoảng nghỉ dưỡng ngay tại nhà",
          category: "Phong cách sống",
        },
      ],
    },
  },
  {
    id: "mock-floor-plan",
    type: "FLOOR_PLAN",
    data: {
      tagline: "Quy hoạch phân khu & Mặt bằng chi tiết",
      heading: "Cấu trúc phân khu & Thiết kế mặt bằng theo tòa",
      description:
        "Tổ hợp được quy hoạch tách biệt giữa phân khu tháp căn hộ ven hồ mật độ thấp và phân khu biệt thự bán đảo khép kín, tối ưu tầm nhìn cùng luồng giao thông riêng tư.",
      masterPlanImage: {
        src: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
        alt: "Tổng mặt bằng quy hoạch phân khu dự án",
        caption: "Sơ đồ tổng thể bố trí Khu Cao tầng The Lake và Khu Thấp tầng The Peninsula",
      },
      zones: [
        {
          id: "zone-highrise-lake",
          name: "Phân khu The Lake Residences",
          zoneType: "Cao tầng",
          summary:
            "2 tòa tháp căn hộ hạng sang ôm trọn tầm nhìn Hồ Tây với sảnh thang máy riêng.",
          towers: [
            {
              id: "tower-l1",
              shortCode: "TÒA L1",
              name: "Tháp L1 — Lakefront",
              summary:
                "Tòa tháp trực diện mặt hồ, mật độ giới hạn 6 căn/sàn với 100% căn hộ có sảnh thang máy riêng.",
              floors: "36 tầng nổi • 3 hầm",
              unitsPerFloor: "6 căn / sàn",
              elevators: "6 thang khách • 1 thang hàng",
              handoverStandard: "Sảnh thang riêng • Liền tường",
              floorPlates: [
                {
                  id: "plate-l1-typical",
                  label: "Mặt bằng tầng điển hình",
                  floorRange: "Tầng 6 – 28",
                  image: {
                    src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                    alt: "Mặt bằng tầng điển hình Tòa L1",
                    caption: "Mặt sàn điển hình 6 căn hộ trục hồ Tòa L1",
                  },
                },
                {
                  id: "plate-l1-sky",
                  label: "Mặt bằng tầng Sky Residence",
                  floorRange: "Tầng 29 – 36",
                  image: {
                    src: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
                    alt: "Mặt bằng tầng Sky Residence Tòa L1",
                    caption: "Mặt sàn giới hạn 4 căn Sky Suite & Penthouse mỗi tầng",
                  },
                },
              ],
              plans: [
                {
                  id: "plan-l1-2br",
                  unitCode: "L1-02 · L1-05",
                  unitType: "2 Phòng ngủ",
                  floorRange: "Tầng 6 – 28",
                  view: "Trực diện Hồ Tây",
                  title: "Căn hộ Lake Deluxe 2PN",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn hộ 2 phòng ngủ Tòa L1",
                      caption: "Mặt bằng bố trí 2D",
                    },
                    {
                      src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                      alt: "Phối cảnh không gian căn hộ 2 phòng ngủ Tòa L1",
                      caption: "Không gian nội thất",
                    },
                  ],
                  areaNet: "76,5 m²",
                  areaGross: "84,2 m²",
                  bedroom: 2,
                  bathroom: 2,
                  direction: "Đông Nam",
                  estimatedPrice: 11_475_000_000,
                  pricePerSqm: 150_000_000,
                  estimatedRentMonthly: 42_000_000,
                  highlights: [
                    "Sảnh thang máy riêng mở trực tiếp vào tiền sảnh căn hộ",
                    "Logia kính tràn dài 6,4m kết nối phòng khách và phòng ngủ chính",
                    "Khu bếp ướt tách biệt kèm sân phơi kín đáo",
                  ],
                },
                {
                  id: "plan-l1-3br",
                  unitCode: "L1-01 · L1-06",
                  unitType: "3 Phòng ngủ",
                  floorRange: "Tầng 6 – 34",
                  view: "Góc 270° Hồ Tây & Vườn nội khu",
                  title: "Căn góc Grand Lake Suite 3PN",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600607688969-a5bfcd646154?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn góc 3 phòng ngủ Tòa L1",
                      caption: "Mặt bằng căn góc 2 mặt thoáng",
                    },
                  ],
                  areaNet: "118,4 m²",
                  areaGross: "129,0 m²",
                  bedroom: 3,
                  bathroom: 3,
                  direction: "Đông Nam – Đông Bắc",
                  estimatedPrice: 18_944_000_000,
                  pricePerSqm: 160_000_000,
                  estimatedRentMonthly: 65_000_000,
                  highlights: [
                    "Căn góc hai mặt thoáng kính Low-E kịch trần",
                    "Phòng Master có phòng thay đồ Walk-in Closet và bồn tắm nằm hướng hồ",
                    "Phòng đa năng linh hoạt làm phòng làm việc hoặc phòng gia nhân",
                  ],
                },
                {
                  id: "plan-l1-penthouse",
                  unitCode: "L1-PH01",
                  unitType: "Penthouse",
                  floorRange: "Tầng 35 – 36",
                  view: "Panorama toàn cảnh Hồ Tây & Sông Hồng",
                  title: "Sky Penthouse Duplex",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng Penthouse thông tầng Tòa L1",
                      caption: "Mặt bằng thông tầng & Sân vườn trên không",
                    },
                  ],
                  areaNet: "268,0 m²",
                  areaGross: "294,5 m²",
                  bedroom: 4,
                  bathroom: 5,
                  direction: "Đông Nam",
                  highlights: [
                    "Thông tầng chiều cao trần phòng khách 6,8m",
                    "Sân vườn riêng và bể sục ngoài trời trên cao",
                  ],
                },
              ],
            },
            {
              id: "tower-l2",
              shortCode: "TÒA L2",
              name: "Tháp L2 — Heritage Park",
              summary:
                "Tòa tháp hướng công viên trung tâm và quảng trường nhạc nước, cơ cấu diện tích linh hoạt cho gia đình trẻ & chuyên gia thuê ở.",
              floors: "32 tầng nổi • 3 hầm",
              unitsPerFloor: "9 căn / sàn",
              elevators: "5 thang khách • 1 thang hàng",
              handoverStandard: "Hoàn thiện tiêu chuẩn quốc tế",
              floorPlates: [
                {
                  id: "plate-l2-typical",
                  label: "Mặt bằng tầng điển hình Tòa L2",
                  floorRange: "Tầng 5 – 32",
                  image: {
                    src: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
                    alt: "Mặt bằng tầng điển hình Tòa L2",
                    caption: "Bố trí mặt sàn chữ L đón gió tự nhiên Tòa L2",
                  },
                },
              ],
              plans: [
                {
                  id: "plan-l2-1br-plus",
                  unitCode: "L2-03 · L2-04",
                  unitType: "1PN + 1",
                  floorRange: "Tầng 5 – 32",
                  view: "Công viên nội khu & Bể bơi",
                  title: "Căn hộ Executive 1PN+1",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn hộ 1PN+1 Tòa L2",
                    },
                  ],
                  areaNet: "54,2 m²",
                  areaGross: "59,8 m²",
                  bedroom: 1,
                  bathroom: 1,
                  direction: "Tây Nam",
                  estimatedPrice: 7_588_000_000,
                  pricePerSqm: 140_000_000,
                  estimatedRentMonthly: 29_000_000,
                  highlights: [
                    "Không gian +1 linh hoạt bố trí bàn làm việc hoặc giường phụ",
                    "Tối ưu suất đầu tư và thanh khoản khai thác cho thuê chuyên gia",
                  ],
                },
                {
                  id: "plan-l2-2br",
                  unitCode: "L2-07 · L2-08",
                  unitType: "2 Phòng ngủ",
                  floorRange: "Tầng 5 – 32",
                  view: "Quảng trường trung tâm",
                  title: "Căn hộ Park Suite 2PN",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn hộ 2 phòng ngủ Tòa L2",
                    },
                  ],
                  areaNet: "71,0 m²",
                  areaGross: "78,4 m²",
                  bedroom: 2,
                  bathroom: 2,
                  direction: "Đông Bắc",
                  highlights: [
                    "Mặt bằng vuông vức không góc chết",
                    "2 phòng ngủ đều tiếp xúc ánh sáng tự nhiên trực tiếp",
                  ],
                },
                {
                  id: "plan-l2-3br-dual",
                  unitCode: "L2-09",
                  unitType: "3 Phòng ngủ",
                  floorRange: "Tầng 10 – 32",
                  view: "Góc công viên & Hồ Tây",
                  title: "Căn góc Dual-Key 3PN",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600607688969-a5bfcd646154?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn hộ Dual-Key 3PN Tòa L2",
                    },
                  ],
                  areaNet: "106,5 m²",
                  areaGross: "116,8 m²",
                  bedroom: 3,
                  bathroom: 3,
                  direction: "Đông Nam",
                  highlights: [
                    "Thiết kế 2 lối vào độc lập (1 căn 2PN + 1 căn Studio khép kín)",
                    "Phù hợp gia đình đa thế hệ hoặc vừa ở vừa cho thuê",
                  ],
                },
              ],
            },
          ],
        },
        {
          id: "zone-lowrise-peninsula",
          name: "Phân khu The Peninsula",
          zoneType: "Thấp tầng",
          summary:
            "Quần thể biệt thự bán đảo và nhà phố thương mại giới hạn, bảo vệ an ninh đa lớp.",
          towers: [
            {
              id: "cluster-v1",
              shortCode: "KHU V1",
              name: "Tiểu khu Biệt thự Ven hồ",
              summary:
                "Dãy biệt thự đơn lập và song lập sở hữu sân vườn cảnh quan riêng cùng hầm để xe kết nối trực tiếp.",
              floors: "3 tầng nổi • 1 tum • 1 hầm",
              unitsPerFloor: "18 căn giới hạn",
              elevators: "Hố chờ thang máy kính trong nhà",
              handoverStandard: "Hoàn thiện mặt ngoài đá tự nhiên",
              plans: [
                {
                  id: "plan-villa-detached",
                  unitCode: "V1-01 → V1-08",
                  unitType: "Biệt thự Đơn lập",
                  floorRange: "3 tầng + 1 tum + 1 hầm",
                  view: "Mặt hồ cảnh quan & Công viên",
                  title: "Biệt thự Đơn lập Mẫu V1-A",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng Biệt thự Đơn lập Mẫu V1-A",
                      caption: "Mặt bằng tổng thể sân vườn & tầng 1",
                    },
                  ],
                  areaNet: "320,0 m² đất",
                  areaGross: "540,0 m² sàn XD",
                  bedroom: 5,
                  bathroom: 6,
                  direction: "Đông Nam",
                  highlights: [
                    "4 mặt thoáng bao quanh bởi sân vườn và hồ cá Koi",
                    "Hầm riêng đỗ 3 ô tô tích hợp hầm rượu & phòng giải trí",
                  ],
                },
                {
                  id: "plan-villa-semi",
                  unitCode: "V1-09 → V1-18",
                  unitType: "Biệt thự Song lập",
                  floorRange: "3 tầng + 1 tum + 1 hầm",
                  view: "Vườn dạo bộ nội khu",
                  title: "Biệt thự Song lập Mẫu V1-B",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng Biệt thự Song lập Mẫu V1-B",
                    },
                  ],
                  areaNet: "198,0 m² đất",
                  areaGross: "385,0 m² sàn XD",
                  bedroom: 4,
                  bathroom: 5,
                  direction: "Tây Bắc",
                  highlights: [
                    "3 mặt sân vườn thoáng rộng, mặt tiền rộng 10m",
                    "Phòng khách thông tầng kết nối hiên trà ngoài trời",
                  ],
                },
              ],
            },
            {
              id: "cluster-sh",
              shortCode: "KHU SH",
              name: "Tiểu khu Boutique Shophouse",
              summary:
                "Dãy nhà phố thương mại hai mặt tiền tiếp giáp trục đại lộ chính và phố đi bộ nội khu.",
              floors: "4,5 tầng nổi • 1 hầm",
              unitsPerFloor: "24 căn mặt đại lộ",
              elevators: "Thang máy riêng tách lối kinh doanh & ở",
              handoverStandard: "Mặt dựng kính khổ lớn tầng 1–2",
              plans: [
                {
                  id: "plan-shophouse-01",
                  unitCode: "SH-01 → SH-24",
                  unitType: "Boutique Shophouse",
                  floorRange: "Tầng 1–2 thương mại • Tầng 3–5 lưu trú",
                  view: "Đại lộ chính & Quảng trường",
                  title: "Boutique Shophouse Hai Mặt Tiền",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng Boutique Shophouse",
                    },
                  ],
                  areaNet: "135,0 m² đất",
                  areaGross: "460,0 m² sàn XD",
                  bedroom: 3,
                  bathroom: 5,
                  direction: "Đông Bắc – Tây Nam",
                  highlights: [
                    "Hai mặt tiền trước sau độc lập lối đi khách hàng và gia chủ",
                    "Mặt tiền ngang 7,5m lý tưởng cho showroom, nhà hàng fine-dining",
                  ],
                },
              ],
            },
          ],
        },
      ],
      tabs: [],
    },
  },
  {
    id: "mock-timeline",
    type: "TIMELINE_PROGRESS",
    data: {
      heading: "Hành trình kiến tạo dự án",
      subHeading:
        "Đủ ba trạng thái để kiểm tra cách hiển thị tiến độ thi công.",
      currentStatus: "Đang hoàn thiện mặt ngoài và cảnh quan",
      steps: [
        {
          id: "timeline-foundation",
          date: "Quý II/2024",
          title: "Khởi công và thi công móng",
          description: "Hoàn thành hệ thống móng cọc và kết cấu tầng hầm.",
          status: "completed",
          image:
            "https://images.unsplash.com/photo-1541888946425-d81bb19480c5?q=80&w=1600&auto=format&fit=crop",
        },
        {
          id: "timeline-finishing",
          date: "Quý III/2026",
          title: "Hoàn thiện nội thất và cảnh quan",
          description:
            "Lắp đặt thiết bị liền tường và hoàn thiện khu vườn trên cao.",
          status: "ongoing",
          image:
            "https://images.unsplash.com/photo-1600607687940-47a04b62d373?q=80&w=1600&auto=format&fit=crop",
        },
        {
          id: "timeline-handover",
          date: "Quý II/2027",
          title: "Bàn giao căn hộ",
          description: "Dự kiến chào đón những cư dân đầu tiên.",
          status: "upcoming",
        },
      ],
    },
  },
  {
    id: "mock-pricing",
    type: "PRICING_TABLE",
    data: {
      heading: "Biểu giá tham khảo",
      subHeading:
        "Số liệu mock dùng để kiểm tra định dạng tiền và các trạng thái giỏ hàng.",
      image:
        "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
      priceList: [
        {
          unitType: "Căn hộ 1 phòng ngủ",
          minPrice: 4_200_000_000,
          maxPrice: 4_800_000_000,
          areaRange: "45–52 m²",
          status: "sold-out",
        },
        {
          unitType: "Căn hộ 2 phòng ngủ",
          minPrice: 6_500_000_000,
          maxPrice: 7_800_000_000,
          areaRange: "68–82 m²",
          status: "available",
        },
        {
          unitType: "Căn hộ 3 phòng ngủ",
          minPrice: 9_200_000_000,
          maxPrice: 11_500_000_000,
          areaRange: "105–128 m²",
          status: "booking",
        },
        {
          unitType: "Penthouse",
          minPrice: 25_000_000_000,
          areaRange: "240–350 m²",
          status: "booking",
        },
      ],
    },
  },
  {
    id: "mock-sales-policy",
    type: "SALES_POLICY",
    data: {
      heading: "Chính sách bán hàng tham khảo",
      subHeading:
        "Các nội dung dưới đây chỉ là mock phục vụ kiểm tra giao diện, không phải cam kết thương mại.",
      image:
        "https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?q=80&w=1600&auto=format&fit=crop",
      policies: [
        {
          title: "Hỗ trợ lãi suất",
          description:
            "Kịch bản mock cho phương án hỗ trợ vay và ân hạn nợ gốc.",
          iconName: "BadgePercent",
        },
        {
          title: "Chiết khấu thanh toán sớm",
          description:
            "Kịch bản mock giúp kiểm tra thẻ ưu đãi có phần mô tả dài.",
          iconName: "TrendingDown",
        },
        {
          title: "Gói nội thất",
          description:
            "Quà tặng mô phỏng dành cho khách hàng hoàn tất giao dịch đúng hạn.",
          iconName: "Gift",
        },
        {
          title: "Đặc quyền cư dân",
          description:
            "Miễn phí quản lý trong thời gian mô phỏng và quyền ưu tiên tiện ích.",
          iconName: "Crown",
        },
      ],
      policyFileUrl: "/documents/mock-sales-policy.pdf",
    },
  },
  {
    id: "mock-financial-lab",
    type: "FINANCIAL_LAB",
    data: {
      tagline: "Phòng thí nghiệm dòng tiền (Mock)",
      heading: "Bài toán dòng tiền & Stress-test sau ân hạn 0%",
      description:
        "Chọn trực tiếp mã căn từ Mặt bằng hoặc tùy chỉnh tỷ lệ vay để mô phỏng nghĩa vụ trả nợ trước và sau khi hết thời gian HTLS.",
      defaultPropertyPrice: 11_475_000_000,
      defaultMonthlyRent: 42_000_000,
      paymentOptions: {
        earlyDiscountPercent: 10,
        gracePeriodMonths: 24,
        maxLtvPercent: 70,
        promoInterestRate: 0,
        floatingInterestRate: 10.5,
        loanTermYears: 20,
        installmentMilestones: [
          { label: "Đặt cọc & Ký HĐMB", monthOffset: 0, percent: 25 },
          { label: "Đợt 2 — Thi công phần thân", monthOffset: 6, percent: 20 },
          { label: "Đợt 3 — Cất nóc", monthOffset: 12, percent: 25 },
          { label: "Đợt 4 — Bàn giao", monthOffset: 24, percent: 25 },
          { label: "Đợt 5 — Nhận Sổ hồng", monthOffset: 30, percent: 5 },
        ],
      },
      riskNotes: [
        "Kịch bản mock minh họa bước nhảy dòng tiền ở tháng thứ 25 khi kết thúc HTLS 0%.",
        "Lợi suất cho thuê thực tế phụ thuộc công suất lấp đầy và chi phí quản lý vận hành.",
      ],
    },
  },
] satisfies ProjectBlock[];

export const MOCK_PROJECT_BLOCKS = projectBlocksSchema.parse(
  RAW_MOCK_PROJECT_BLOCKS,
);
