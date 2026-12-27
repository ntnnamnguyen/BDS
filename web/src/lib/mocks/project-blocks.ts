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
        { label: "Chủ đầu tư", value: "CapitaLand & Hiền Đức" },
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
              category: "Hạ tầng kết nối",
              status: "OPERATIONAL",
            },
            {
              name: "Cầu Nhật Tân",
              value: "5",
              unit: "min",
              coordinates: { lat: 21.095, lng: 105.819 },
              category: "Hạ tầng kết nối",
              status: "OPERATIONAL",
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
              category: "Giáo dục & Tiện ích",
              status: "OPERATIONAL",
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
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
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
            "https://images.unsplash.com/photo-1518005020951-eccb494ad742?q=80&w=1600&auto=format&fit=crop",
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
      heading: "Không gian kiến trúc ven Hồ Tây",
      subHeading:
        "Hình ảnh sảnh căn hộ, trục căn góc và cảnh quan thực tế tại Quảng An.",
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
            "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
        },
        {
          id: "timeline-finishing",
          date: "Quý III/2026",
          title: "Hoàn thiện nội thất và cảnh quan",
          description:
            "Lắp đặt thiết bị liền tường và hoàn thiện khu vườn trên cao.",
          status: "ongoing",
          image:
            "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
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
      vatNote:
        "Giá gồm VAT, chưa gồm 2% KPBT và chiết khấu thanh toán sớm.",
      optimizationGuide: [
        "So sánh đơn giá thông thủy theo tầng và hướng trước khi đặt cọc.",
        "Đối chiếu chi phí lãi vay sau thời gian ưu đãi với phương án trả sớm.",
        "Dự phòng thêm 2% KPBT và chi phí hoàn thiện nội thất ban đầu.",
      ],
      priceList: [
        {
          unitType: "Căn hộ 1 phòng ngủ",
          minPrice: 4_200_000_000,
          maxPrice: 4_800_000_000,
          areaRange: "45–52 m²",
          pricePerSqmRange: "92 – 96 tr/m²",
          optimizationNote: "Vốn ban đầu thấp · dễ khai thác thuê",
          status: "sold-out",
        },
        {
          unitType: "Căn hộ 2 phòng ngủ",
          minPrice: 6_500_000_000,
          maxPrice: 7_800_000_000,
          areaRange: "68–82 m²",
          pricePerSqmRange: "94 – 98 tr/m²",
          optimizationNote: "Thanh khoản cao · cân bằng ở và thuê",
          status: "available",
        },
        {
          unitType: "Căn hộ 3 phòng ngủ",
          minPrice: 9_200_000_000,
          maxPrice: 11_500_000_000,
          areaRange: "105–128 m²",
          pricePerSqmRange: "88 – 92 tr/m²",
          optimizationNote: "Đơn giá mềm hơn · hợp ở dài hạn",
          status: "booking",
        },
        {
          unitType: "Penthouse",
          minPrice: 25_000_000_000,
          areaRange: "240–350 m²",
          pricePerSqmRange: "Từ 104 tr/m²",
          optimizationNote: "Quỹ căn giới hạn · ưu tiên vốn tự có",
          status: "booking",
        },
      ],
    },
  },
  {
    id: "mock-sales-policy",
    type: "SALES_POLICY",
    data: {
      heading: "Chính sách giao dịch tham khảo",
      subHeading:
        "Ghi nhận phương thức thanh toán chuyển nhượng và hỗ trợ lãi suất tham chiếu tại thời điểm khảo sát.",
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
            "Miễn phí quản lý trong 24 tháng đầu và quyền ưu tiên tiện ích câu lạc bộ cư dân.",
          iconName: "Crown",
        },
      ],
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

const RAW_MOCK_CIPUTRA_VILLA_BLOCKS = [
  {
    id: "ciputra-overview",
    type: "PROJECT_OVERVIEW",
    data: {
      tagline: "Thấp tầng & Biệt thự · Ciputra Tây Hồ",
      heading: "Biệt thự song lập & đơn lập có Sổ đỏ từng lô trong khu compound Ciputra",
      leadParagraph:
        "Khu K & T thuộc giai đoạn hoàn thiện của Khu đô thị Nam Thăng Long (Ciputra), nổi bật với mật độ cây xanh lớn, đường nội khu yên tĩnh và tệp hàng xóm chuyên gia ngoại giao – UNIS.",
      content:
        "Khác với các dự án chung cư hình thành trong tương lai, quỹ biệt thự Khu K & T giao dịch trên thị trường thứ cấp với giấy chứng nhận quyền sử dụng đất (Sổ đỏ) sẵn từng lô.\n\nNgười mua cần kiểm tra kỹ hiện trạng kết cấu thô hoặc hoàn thiện của chủ cũ, chi phí cải tạo thực tế (thường từ 4–7 tỷ đồng với căn thô) và phí quản lý sân vườn nội khu trước khi chốt mức giá.",
      image:
        "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
      imageAlt: "Cảnh quan biệt thự thấp tầng Ciputra Tây Hồ",
      keyFacts: [
        { label: "Dòng sản phẩm", value: "Biệt thự Song lập & Đơn lập" },
        { label: "Diện tích đất", value: "140 m² – 396 m²" },
        { label: "Mật độ xây dựng lô", value: "38% – 45% (3 tầng + tum)" },
        { label: "Pháp lý sở hữu", value: "Sổ đỏ từng lô · Lâu dài" },
        { label: "Phí quản lý KĐT", value: "12.000 – 15.000 đ/m² đất/tháng" },
        { label: "Độ cao tầng", value: "3 tầng nổi, khoảng lùi sân trước sau" },
      ],
      highlights: [
        "Sẵn sổ đỏ công chứng sang tên ngay, không phụ thuộc tiến độ xây dựng",
        "Đi bộ tới trường quốc tế UNIS Hanoi, SIS và Hanoi Academy",
        "Hạ tầng giao thông đồng bộ kết nối Võ Chí Công & Cầu Nhật Tân",
        "Nguồn cung thấp tầng có cổng bảo vệ 24/7 ngày càng khan hiếm tại Tây Hồ",
      ],
    },
  },
  {
    id: "ciputra-location",
    type: "LOCATION",
    data: {
      tagline: "Vị trí dự án",
      heading: "Trung tâm khu compound Quốc tế Ciputra — Phú Thượng",
      description:
        "Tiếp cận trực tiếp trục Võ Chí Công — cầu Nhật Tân, chỉ 5 phút tới Lotte Mall West Lake và 18 phút tới sân bay Nội Bài.",
      mapConfig: {
        lat: 21.077,
        lng: 105.804,
        zoom: 14.5,
        style: "minimal-light",
        address: "Khu K & T, Ciputra Hanoi, Phú Thượng, Tây Hồ, Hà Nội",
      },
      poiGroups: [
        {
          groupName: "Giáo dục & Tiện ích",
          items: [
            {
              name: "UNIS Hanoi",
              value: "3",
              unit: "min",
              coordinates: { lat: 21.075, lng: 105.809 },
              highlight: true,
              category: "Giáo dục & Tiện ích",
              status: "OPERATIONAL",
            },
            {
              name: "Lotte Mall West Lake",
              value: "6",
              unit: "min",
              coordinates: { lat: 21.074, lng: 105.815 },
              category: "Mua sắm & Giải trí",
              status: "OPERATIONAL",
            },
          ],
        },
        {
          groupName: "Hạ tầng kết nối",
          items: [
            {
              name: "Sân bay Nội Bài",
              value: "18",
              unit: "min",
              coordinates: { lat: 21.213, lng: 105.804 },
              category: "Hạ tầng kết nối",
              status: "OPERATIONAL",
            },
          ],
        },
      ],
      highlights: [
        {
          title: "Cộng đồng cư dân",
          content: "Tập trung chuyên gia Liên Hợp Quốc, đại sứ quán và chủ doanh nghiệp.",
        },
        {
          title: "Lưu ý giao thông",
          content: "Đầu đường Phạm Văn Đồng – An Dương Vương có thể ùn nhẹ giờ đưa đón học sinh.",
        },
      ],
    },
  },
  {
    id: "ciputra-floor-plan",
    type: "FLOOR_PLAN",
    data: {
      tagline: "Phân lô & Mẫu điển hình",
      heading: "Cơ cấu lô Song lập Khu K & Đơn lập Khu T",
      description:
        "Chọn mẫu lô bên dưới để xem diện tích đất, công năng sàn xây dựng và đẩy thẳng thông số sang Bài toán dòng tiền.",
      tabs: [],
      zones: [
        {
          id: "ciputra-zone-k",
          name: "Phân khu K & T (Compound)",
          zoneType: "Thấp tầng khép kín",
          summary: "Bàn giao hạ tầng hoàn chỉnh, dân cư đã về ở ~85%.",
          towers: [
            {
              id: "ciputra-cluster-kt",
              name: "Dãy Song lập K & Đơn lập T",
              shortCode: "K-T",
              floors: "3 tầng + tum",
              unitsPerFloor: "Lô đất độc lập",
              handoverStandard: "Thô bên ngoài hoặc hoàn thiện từ chủ cũ",
              plans: [
                {
                  id: "ciputra-k-180",
                  title: "Song lập Khu K — Lô tiêu chuẩn 180 m²",
                  unitCode: "K-SL180",
                  unitType: "Biệt thự Song lập",
                  floorRange: "3 tầng nổi",
                  view: "Công viên nội khu",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mẫu biệt thự song lập 180m2 Ciputra Khu K",
                    },
                  ],
                  areaNet: "180 m² đất",
                  areaGross: "315 m² sàn XD",
                  bedroom: 4,
                  bathroom: 4,
                  direction: "Đông Nam",
                  highlights: ["Sẵn sổ đỏ sang tên", "Mặt tiền 9m", "Vỉa hè rộng 2 xe đỗ"],
                  estimatedPrice: 64_500_000_000,
                  pricePerSqm: 358_000_000,
                  estimatedRentMonthly: 115_000_000,
                },
                {
                  id: "ciputra-t-320",
                  title: "Đơn lập góc Khu T — Lô 320 m²",
                  unitCode: "T-DL320",
                  unitType: "Biệt thự Đơn lập",
                  floorRange: "3 tầng + sân vườn",
                  view: "Trục cây xanh & Hồ điều hòa",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mẫu biệt thự đơn lập 320m2 Ciputra Khu T",
                    },
                  ],
                  areaNet: "320 m² đất",
                  areaGross: "460 m² sàn XD",
                  bedroom: 5,
                  bathroom: 6,
                  direction: "Nam",
                  highlights: ["2 mặt thoáng", "Sân vườn riêng >150 m²", "Khách UNIS thuê dài hạn"],
                  estimatedPrice: 96_000_000_000,
                  pricePerSqm: 300_000_000,
                  estimatedRentMonthly: 165_000_000,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: "ciputra-facilities",
    type: "FACILITIES_GRID",
    data: {
      heading: "Hệ sinh thái nội khu compound Ciputra",
      subHeading: "Quy hoạch xanh khép kín và cụm trường quốc tế hàng đầu Tây Hồ.",
      layout: "grid",
      items: [
        {
          id: "ciputra-fac-unis",
          title: "Cụm trường Quốc tế UNIS & SIS",
          description: "Cách cổng Khu K chỉ 3–5 phút đi bộ an toàn trên trục đường nội khu.",
          image: "https://images.unsplash.com/photo-1494526585095-c41746248156?q=80&w=1600&auto=format&fit=crop",
          iconName: "Trees",
          category: "Giáo dục",
        },
        {
          id: "ciputra-fac-club",
          title: "Ciputra Club & Sân tập Golf",
          description: "Sân tập golf 38 làn, bể bơi bốn mùa và khu thể thao chuyên biệt.",
          image: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1600&auto=format&fit=crop",
          iconName: "Waves",
          category: "Thể thao",
        },
        {
          id: "ciputra-fac-security",
          title: "Kiểm soát an ninh compound 24/7",
          description: "Barie từng phân khu, kiểm soát khách ra vào và hệ thống đường dạo bộ Eco Path 7km.",
          image: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
          iconName: "Home",
          category: "An ninh",
        },
      ],
    },
  },
  {
    id: "ciputra-gallery",
    type: "IMAGE_GALLERY",
    data: {
      heading: "Hình ảnh Khu K & Khu T Ciputra",
      subHeading: "Kiến trúc biệt thự song lập, sân vườn riêng và trục đường nội khu nhiều cây xanh.",
      layout: "grid",
      aspectRatio: "video",
      images: [
        {
          id: "ciputra-gal-1",
          url: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
          alt: "Mặt tiền biệt thự song lập Ciputra Khu K",
          caption: "Lô song lập Khu K mặt tiền 9m có sân vườn trước",
          category: "Kiến trúc",
        },
        {
          id: "ciputra-gal-2",
          url: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1600&auto=format&fit=crop",
          alt: "Không gian sân vườn biệt thự đơn lập Khu T",
          caption: "Khoảng lùi cây xanh tại cụm đơn lập Khu T",
          category: "Cảnh quan",
        },
        {
          id: "ciputra-gal-3",
          url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
          alt: "Phòng khách cải tạo nội thất cho thuê Expat",
          caption: "Gợi ý hoàn thiện nội thất tiêu chuẩn chuyên gia ngoại giao",
          category: "Nội thất",
        },
      ],
    },
  },
  {
    id: "ciputra-pricing",
    type: "PRICING_TABLE",
    data: {
      heading: "Mặt bằng giá chuyển nhượng Khu K & T (T12/2026)",
      subHeading: "Giao dịch thứ cấp sẵn Sổ đỏ, đơn giá quy đổi theo m² đất tùy vị trí góc và hiện trạng.",
      vatNote:
        "Giá chào thứ cấp chưa gồm thuế TNCN 2%, lệ phí trước bạ 0,5% và chi phí hoàn thiện nội thất.",
      optimizationGuide: [
        "Tách riêng giá trị đất và chi phí xây thô/hoàn thiện khi so sánh giữa Khu K và Khu T.",
        "Kiểm tra hiện trạng Sổ đỏ, mật độ xây dựng và phần lùi trước khi chốt cọc.",
        "Ưu tiên lô đường nội khu yên tĩnh nếu mua ở dài hạn để tránh chênh lệch giá mặt đường.",
      ],
      priceList: [
        {
          unitType: "Biệt thự Song lập Khu K (140–180 m²)",
          minPrice: 62_000_000_000,
          maxPrice: 74_000_000_000,
          areaRange: "140–180 m² đất",
          pricePerSqmRange: "390 – 440 tr/m² đất",
          optimizationNote: "Thanh khoản tốt · chi phí giữ tài sản gọn",
          status: "available",
        },
        {
          unitType: "Biệt thự Đơn lập Khu T (230–320 m²)",
          minPrice: 78_000_000_000,
          maxPrice: 98_000_000_000,
          areaRange: "230–320 m² đất",
          pricePerSqmRange: "285 – 340 tr/m² đất",
          optimizationNote: "Đơn giá đất thấp hơn · dự phòng gói cải tạo",
          status: "available",
        },
      ],
    },
  },
  {
    id: "ciputra-timeline",
    type: "TIMELINE_PROGRESS",
    data: {
      heading: "Lịch sử phát triển & Tình trạng khai thác Khu K & T",
      subHeading: "Hạ tầng đã bàn giao đồng bộ và vận hành ổn định trên 85% cư dân về ở.",
      currentStatus: "Đã bàn giao · Sẵn Sổ đỏ công chứng từng lô",
      steps: [
        {
          id: "ciputra-tl-1",
          date: "2016–2018",
          title: "Bàn giao xây thô & hoàn thiện hạ tầng",
          description: "Hoàn thành toàn bộ mạng lưới điện âm, cây xanh và trạm an ninh nội khu.",
          status: "completed",
          image: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
        },
        {
          id: "ciputra-tl-2",
          date: "2019–2024",
          title: "Cấp Giấy chứng nhận quyền sử dụng đất (Sổ đỏ)",
          description: "100% quỹ lô thương mại đủ điều kiện sang tên công chứng trực tiếp.",
          status: "completed",
        },
        {
          id: "ciputra-tl-3",
          date: "Hiện tại T12/2026",
          title: "Hưởng lợi trực tiếp trục Lotte Mall West Lake",
          description: "Mức giá thuê biệt thự hoàn thiện dao động 4.500–6.800 USD/tháng.",
          status: "ongoing",
          image: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1600&auto=format&fit=crop",
        },
      ],
    },
  },
  {
    id: "ciputra-policy",
    type: "SALES_POLICY",
    data: {
      heading: "Quy trình giao dịch & Chi phí lưu ý khi mua thứ cấp",
      subHeading: "Do mua bán chuyển nhượng giữa cá nhân với cá nhân, không áp dụng chính sách ân hạn 0%.",
      image: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1600&auto=format&fit=crop",
      policies: [
        {
          title: "Công chứng sang tên Sổ đỏ ngay",
          description: "Thủ tục chuyển nhượng thực hiện tại Văn phòng công chứng và nhận sổ sau 10–15 ngày làm việc.",
          iconName: "Crown",
        },
        {
          title: "Dự toán ngân sách hoàn thiện 4–7 tỷ",
          description: "Nếu mua căn thô chưa lắp nội thất, cần cộng thêm chi phí cải tạo thang máy gia đình và sân vườn.",
          iconName: "BadgePercent",
        },
        {
          title: "Điều kiện thế chấp ngân hàng",
          description: "Ngân hàng định giá thường thấp hơn 10–15% so với giá thị trường khu vực Tây Hồ.",
          iconName: "TrendingDown",
        },
      ],
    },
  },
  {
    id: "ciputra-financial-lab",
    type: "FINANCIAL_LAB",
    data: {
      tagline: "Stress-Test Thấp tầng",
      heading: "Bài toán dòng tiền & Bù lãi biệt thự Ciputra",
      description:
        "Với bất động sản giá trị từ 60 tỷ trở lên, tỷ suất thuê Expat chỉ dao động 2%–3,5%/năm. Chỉ dùng đòn bẩy ngân hàng thấp (<= 30%–40%) hoặc giữ tiền mặt cao.",
      defaultPropertyPrice: 64_500_000_000,
      defaultMonthlyRent: 115_000_000,
      paymentOptions: {
        earlyDiscountPercent: 2,
        gracePeriodMonths: 0,
        maxLtvPercent: 50,
        promoInterestRate: 8.5,
        floatingInterestRate: 11,
        loanTermYears: 15,
      },
      riskNotes: [
        "Giao dịch thứ cấp không còn chính sách ân hạn 0% từ chủ đầu tư — lãi vay tính ngay từ tháng giải ngân đầu tiên.",
        "Dự trù thêm 4–7 tỷ đồng nếu mua căn bàn giao thô cần hoàn thiện tiêu chuẩn Expat.",
      ],
    },
  },
] satisfies ProjectBlock[];

export const MOCK_CIPUTRA_VILLA_BLOCKS = projectBlocksSchema.parse(
  RAW_MOCK_CIPUTRA_VILLA_BLOCKS,
);

const RAW_MOCK_STARLAKE_PRIME_BLOCKS = [
  {
    id: "starlake-overview",
    type: "PROJECT_OVERVIEW",
    data: {
      tagline: "Lõi Tây Hồ Tây · Daewoo E&C",
      heading: "Phân khu cao tầng K8CT1 nhìn trực diện trục hồ điều hòa Starlake",
      leadParagraph:
        "Starlake The Prime (Lô K8CT1) được phát triển bởi Daewoo E&C với 2 tòa tháp quy hoạch mật độ 31%, kết nối trực tiếp tuyến Metro số 2 và lõi hành chính mới Tây Hồ Tây.",
      content:
        "Sau khi các giai đoạn H9 và K3–K5–K7 đã đi vào vận hành ổn định cùng tệp cư dân chuyên gia Hàn Quốc thuê kín, lô K8CT1 tập trung vào cơ cấu căn hộ diện tích lớn (86–154 m²) và lõi 5 thang máy tốc độ cao mỗi tòa.\n\nKhối đế tách lối đi sảnh cư dân khỏi dãy shophouse công viên, giữ độ riêng tư và hạn chế tiếng ồn trục đường 40m.",
      image:
        "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
      imageAlt: "Phối cảnh phân khu Starlake The Prime K8CT1",
      keyFacts: [
        { label: "Chủ đầu tư", value: "Daewoo E&C (Hàn Quốc)" },
        { label: "Tổng diện tích lô K8CT1", value: "2,5 ha" },
        { label: "Mật độ xây dựng", value: "31%" },
        { label: "Quy mô tòa tháp", value: "26 tầng nổi · 2 tháp K8 · 3 tầng hầm" },
        { label: "Số lượng căn hộ", value: "284 căn giới hạn" },
        { label: "Hình thức sở hữu", value: "Lâu dài (Việt Nam) · 50 năm (Nước ngoài)" },
      ],
      highlights: [
        "Mật độ 8–10 căn/sàn với 5 thang máy tốc độ cao tách riêng thang hàng",
        "Đi bộ 3 phút tới trường quốc tế The Dewey Schools & công viên hồ trung tâm",
        "Đón tuyến đường sắt đô thị số 2 (Nam Thăng Long – Trần Hưng Đạo)",
        "Cộng đồng chuyên gia nước ngoài hiện hữu từ các giai đoạn K3–K7 liền kề",
      ],
    },
  },
  {
    id: "starlake-location",
    type: "LOCATION",
    data: {
      tagline: "Trung tâm hành chính Tây Hồ Tây",
      heading: "Giao điểm đường 40m Võ Chí Công — Phạm Văn Đồng",
      description:
        "Nằm trên trục nội khu rộng 40m của KĐT Starlake Tây Hồ Tây, di chuyển thẳng tới Hồ Tây trong 5 phút và sân bay Nội Bài trong 20–22 phút.",
      mapConfig: {
        lat: 21.057,
        lng: 105.788,
        zoom: 14.5,
        style: "minimal-light",
        address: "Lô K8CT1, KĐT Starlake Tây Hồ Tây, Xuân Tảo, Hà Nội",
      },
      poiGroups: [
        {
          groupName: "Giáo dục & Giao thông công cộng",
          items: [
            {
              name: "Trường Quốc tế Dewey Starlake",
              value: "3",
              unit: "min",
              coordinates: { lat: 21.059, lng: 105.792 },
              highlight: true,
              category: "Giáo dục & Tiện ích",
              status: "OPERATIONAL",
            },
            {
              name: "Ga Metro số 2 Starlake (dự kiến)",
              value: "4",
              unit: "min",
              coordinates: { lat: 21.054, lng: 105.796 },
              category: "Hạ tầng kết nối",
              status: "PLANNED",
            },
          ],
        },
        {
          groupName: "Kết nối vùng",
          items: [
            {
              name: "Hồ Tây (Lạc Long Quân)",
              value: "6",
              unit: "min",
              coordinates: { lat: 21.064, lng: 105.811 },
              category: "Công viên & Cảnh quan",
              status: "OPERATIONAL",
            },
            {
              name: "Sân bay Nội Bài",
              value: "22",
              unit: "min",
              coordinates: { lat: 21.213, lng: 105.804 },
              category: "Hạ tầng kết nối",
              status: "OPERATIONAL",
            },
          ],
        },
      ],
      highlights: [
        {
          title: "Trục đường nội khu 40m",
          content: "Không bị điểm nghẽn giao thông trực tiếp trên mặt đường Vành đai 2,5 – 3.",
        },
        {
          title: "Hạ tầng trường học & văn phòng",
          content: "Liền kề Samsung R&D Center và cụm văn phòng Bộ/Ngành mới.",
        },
      ],
    },
  },
  {
    id: "starlake-floor-plan",
    type: "FLOOR_PLAN",
    data: {
      tagline: "Mặt bằng Lô K8CT1",
      heading: "Cơ cấu 2 tòa K8-A & K8-B (8–10 căn/sàn)",
      description:
        "Chọn trục căn điển hình tại Starlake The Prime để xem hướng nhìn hồ trung tâm và kiểm tra dòng tiền vay sau ân hạn.",
      tabs: [],
      zones: [
        {
          id: "starlake-zone-k8",
          name: "Phân khu Trung tâm K8 (Starlake)",
          zoneType: "Cao tầng lõi KĐT",
          summary: "Gồm 2 tòa K8-A và K8-B cao 26 tầng nổi, 3 tầng hầm đỗ xe liên thông.",
          towers: [
            {
              id: "starlake-tower-k8a",
              name: "Tháp K8-A (Hướng Hồ & Dewey)",
              shortCode: "K8A",
              floors: "26 tầng nổi · 3 tầng hầm",
              unitsPerFloor: "8 căn/sàn · 5 thang máy",
              handoverStandard: "Hoàn thiện cao cấp nhập khẩu Hàn Quốc & Châu Âu",
              plans: [
                {
                  id: "starlake-k8a-2pn",
                  title: "Căn hộ 2 phòng ngủ — Trục góc 86 m²",
                  unitCode: "K8A-02",
                  unitType: "2 Phòng ngủ",
                  floorRange: "Tầng 6–22",
                  view: "Trục công viên nội khu",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn 2PN 86m2 Starlake K8CT1",
                      caption: "Mặt bằng 2D",
                    },
                    {
                      src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                      alt: "Không gian phòng khách và bếp căn 2PN K8A-02",
                      caption: "Phòng khách & Bếp",
                    },
                    {
                      src: "https://images.unsplash.com/photo-1600607688969-a5bfcd646154?q=80&w=1600&auto=format&fit=crop",
                      alt: "Phòng ngủ Master căn 2PN K8A-02 Starlake K8CT1",
                      caption: "Phòng ngủ Master",
                    },
                    {
                      src: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?q=80&w=1600&auto=format&fit=crop",
                      alt: "Tầm nhìn công viên nội khu từ căn 2PN K8A-02",
                      caption: "Tầm nhìn công viên",
                    },
                  ],
                  areaNet: "86 m²",
                  areaGross: "94 m²",
                  bedroom: 2,
                  bathroom: 2,
                  direction: "Đông Nam",
                  highlights: ["Logia phơi đồ kín", "Bếp tách riêng khu ăn", "Tối ưu cho thuê chuyên gia"],
                  estimatedPrice: 17_800_000_000,
                  pricePerSqm: 207_000_000,
                  estimatedRentMonthly: 44_000_000,
                  isFeatured: true,
                  featuredLabel: "Tối ưu cho thuê",
                  featuredReason:
                    "Trục góc Đông Nam thoáng mát, dễ cho chuyên gia Hàn thuê dài hạn.",
                },
                {
                  id: "starlake-k8a-3pn",
                  title: "Căn hộ 3 phòng ngủ — Nhìn hồ trung tâm 113 m²",
                  unitCode: "K8A-05",
                  unitType: "3 Phòng ngủ",
                  floorRange: "Tầng 10–25",
                  view: "Hồ điều hòa Starlake",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn 3PN 113m2 Starlake K8CT1",
                      caption: "Mặt bằng 2D",
                    },
                    {
                      src: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
                      alt: "Không gian sinh hoạt chung căn 3PN K8A-05 Starlake K8CT1",
                      caption: "Phòng khách & Bếp",
                    },
                    {
                      src: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1600&auto=format&fit=crop",
                      alt: "Tầm nhìn hồ điều hòa từ căn 3PN K8A-05",
                      caption: "Tầm nhìn hồ điều hòa",
                    },
                  ],
                  areaNet: "113 m²",
                  areaGross: "123 m²",
                  bedroom: 3,
                  bathroom: 2,
                  direction: "Nam",
                  highlights: ["2 mặt thoáng góc", "Trần cao 3,15m", "Tỷ suất thuê Expat Hàn ổn định"],
                  estimatedPrice: 23_800_000_000,
                  pricePerSqm: 210_600_000,
                  estimatedRentMonthly: 56_000_000,
                  isFeatured: true,
                  featuredLabel: "Tối ưu ở gia đình",
                  featuredReason:
                    "2 mặt thoáng hướng Nam nhìn trực diện hồ điều hòa Starlake.",
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: "starlake-pricing",
    type: "PRICING_TABLE",
    data: {
      heading: "Khung giá tham khảo Lô K8CT1 (Gồm VAT)",
      subHeading:
        "Đơn giá khảo sát thực tế giỏ hàng K8CT1 T12/2026 theo từng loại căn.",
      vatNote:
        "Giá gồm VAT, chưa gồm 2% KPBT và chiết khấu thanh toán sớm.",
      optimizationGuide: [
        "Ưu tiên trục tầng trung view nội khu/công viên nếu muốn tối ưu chênh lệch đơn giá tầng cao.",
        "So sánh trực tiếp giá thực trả giữa phương án chiết khấu TTS và gói vay ân hạn HTLS.",
        "Cân nhắc thời điểm vào tiền từng đợt để giữ đệm thanh khoản tối thiểu 6–12 tháng.",
      ],
      priceList: [
        {
          unitType: "Căn hộ 2 phòng ngủ",
          minPrice: 16_800_000_000,
          maxPrice: 21_200_000_000,
          areaRange: "86–98 m²",
          pricePerSqmRange: "195 – 216 tr/m²",
          optimizationNote: "Dễ cho thuê · tối ưu vay HTLS",
          status: "booking",
        },
        {
          unitType: "Căn hộ 3 phòng ngủ",
          minPrice: 21_200_000_000,
          maxPrice: 27_400_000_000,
          areaRange: "113–128 m²",
          pricePerSqmRange: "187 – 214 tr/m²",
          optimizationNote: "Đơn giá / m² tối ưu · hợp ở dài hạn",
          status: "available",
        },
        {
          unitType: "Căn hộ 4 phòng ngủ Dual-key",
          minPrice: 31_500_000_000,
          maxPrice: 37_500_000_000,
          areaRange: "148–154 m²",
          pricePerSqmRange: "212 – 245 tr/m²",
          optimizationNote: "Ở kết hợp cho thuê · tối ưu vốn tự có",
          status: "booking",
        },
      ],
    },
  },
  {
    id: "starlake-facilities",
    type: "FACILITIES_GRID",
    data: {
      heading: "Đặc quyền tiện ích Lô K8CT1 & Công viên Hồ Starlake",
      subHeading: "Thừa hưởng trực tiếp công viên 4,5 ha, trường Dewey và khu hành chính mới Tây Hồ Tây.",
      layout: "grid",
      items: [
        {
          id: "starlake-fac-lake",
          title: "Công viên hồ trung tâm Starlake",
          description: "Đường dạo bộ ven hồ, quảng trường nhạc nước và không gian chạy bộ buổi sáng.",
          image: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?q=80&w=1600&auto=format&fit=crop",
          iconName: "Trees",
          category: "Cảnh quan",
        },
        {
          id: "starlake-fac-pool",
          title: "Bể bơi bốn mùa & Sky Lounge",
          description: "Khu bể bơi tràn nội khu tách riêng cho cư dân 2 tòa K8CT1.",
          image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
          iconName: "Waves",
          category: "Sức khỏe",
        },
        {
          id: "starlake-fac-school",
          title: "Cụm giáo dục The Dewey Schools",
          description: "Con trẻ đi bộ nội khu an toàn không băng qua đường vành đai.",
          image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
          iconName: "Home",
          category: "Giáo dục",
        },
      ],
    },
  },
  {
    id: "starlake-gallery",
    type: "IMAGE_GALLERY",
    data: {
      heading: "Thư viện hình ảnh & Phối cảnh Starlake K8CT1",
      subHeading: "Ảnh phối cảnh 2 tháp K8-A, K8-B và hạ tầng trục đường 40m đã thông xe.",
      layout: "grid",
      aspectRatio: "video",
      images: [
        {
          id: "starlake-gal-1",
          url: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
          alt: "Toàn cảnh hai tòa tháp cao tầng Starlake K8CT1",
          caption: "Phân khu cao tầng K8CT1 lõi Starlake Tây Hồ Tây",
          category: "Kiến trúc",
        },
        {
          id: "starlake-gal-2",
          url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
          alt: "Phòng khách căn 3PN nhìn hồ Starlake",
          caption: "Không gian sinh hoạt chung căn 113 m² cửa kính Low-E",
          category: "Nội thất",
        },
        {
          id: "starlake-gal-3",
          url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
          alt: "Trục đường 40m và Samsung R&D gần Lô K8CT1",
          caption: "Hạ tầng lõi đô thị đồng bộ sẵn cư dân Hàn Quốc",
          category: "Hạ tầng",
        },
      ],
    },
  },
  {
    id: "starlake-timeline",
    type: "TIMELINE_PROGRESS",
    data: {
      heading: "Tiến độ pháp lý & Thi công Lô K8CT1",
      subHeading: "Theo dõi các mốc triển khai thực tế từ hoàn thiện phần ngầm tới dự kiến bàn giao T8/2028.",
      currentStatus: "Đang thi công phần thân · Mở bán đợt chính thức",
      steps: [
        {
          id: "starlake-tl-1",
          date: "Quý IV/2025",
          title: "Hoàn thành phần móng & Nghiệm thu 3 tầng hầm",
          description: "Đủ điều kiện mở bán nhà ở hình thành trong tương lai theo thông báo Sở Xây dựng.",
          status: "completed",
          image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
        },
        {
          id: "starlake-tl-2",
          date: "T12/2026 (Hiện tại)",
          title: "Thi công kết cấu thân tháp K8-A & K8-B",
          description: "Tiến độ xây dựng duy trì bình quân 3–4 sàn/tháng bởi tổng thầu Daewoo E&C.",
          status: "ongoing",
          image: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
        },
        {
          id: "starlake-tl-3",
          date: "Dự kiến T8/2028",
          title: "Bàn giao căn hộ & Hoàn thiện Sổ hồng",
          description: "Nhận nhà vận hành và làm thủ tục cấp Giấy chứng nhận từng căn.",
          status: "upcoming",
        },
      ],
    },
  },
  {
    id: "starlake-policy",
    type: "SALES_POLICY",
    data: {
      heading: "Chính sách thanh toán & Hỗ trợ lãi suất dự kiến K8CT1",
      subHeading: "So sánh 3 phương án thanh toán chuẩn theo tiến độ, thanh toán sớm và vay ân hạn 24 tháng.",
      image: "https://images.unsplash.com/photo-1560520653-9e0e4c89eb11?q=80&w=1600&auto=format&fit=crop",
      policies: [
        {
          title: "Gói vay HTLS 0% trong 24 tháng",
          description: "Tỷ lệ cho vay tối đa 65% GTCH, miễn trả gốc và lãi trong giai đoạn xây dựng tới khi nhận nhà.",
          iconName: "BadgePercent",
        },
        {
          title: "Chiết khấu 8% khi thanh toán sớm",
          description: "Áp dụng cho khách hàng thanh toán 70% bằng vốn tự có không dùng đòn bẩy.",
          iconName: "TrendingDown",
        },
        {
          title: "Miễn 2 năm phí dịch vụ quản lý",
          description: "Áp dụng kể từ ngày nhận thông báo bàn giao thực tế của chủ đầu tư Daewoo E&C.",
          iconName: "Gift",
        },
      ],
    },
  },
  {
    id: "starlake-financial-lab",
    type: "FINANCIAL_LAB",
    data: {
      tagline: "Stress-Test Starlake K8CT1",
      heading: "Tính dòng tiền sau hết ân hạn lãi suất 24 tháng",
      description:
        "Kiểm tra áp lực trả nợ gốc + lãi thả nổi từ tháng thứ 25 trên mặt bằng giá 187–245 tr/m² tại Starlake Lô K8CT1.",
      defaultPropertyPrice: 23_800_000_000,
      defaultMonthlyRent: 56_000_000,
      paymentOptions: {
        earlyDiscountPercent: 8,
        gracePeriodMonths: 24,
        maxLtvPercent: 65,
        promoInterestRate: 0,
        floatingInterestRate: 10.5,
        loanTermYears: 20,
      },
      riskNotes: [
        "Nếu vay trên 50%, mức chênh lệch giữa tiền trả ngân hàng sau ân hạn (~125–155 tr/th) và tiền thuê (~56 tr/th) là rất lớn.",
        "Dự kiến bàn giao T8/2028, người mua cần dự phòng dòng vốn trong suốt 2 năm xây dựng.",
      ],
    },
  },
] satisfies ProjectBlock[];

export const MOCK_STARLAKE_PRIME_BLOCKS = projectBlocksSchema.parse(
  RAW_MOCK_STARLAKE_PRIME_BLOCKS,
);

const RAW_MOCK_NGOAI_GIAO_DOAN_BLOCKS = [
  {
    id: "ngd-overview",
    type: "PROJECT_OVERVIEW",
    data: {
      tagline: "Ngoại Giao Đoàn · Xuân Tảo, Tây Hồ Tây",
      heading: "Tòa căn hộ đã có Sổ hồng liền kề công viên Đại Sứ Quán & hồ điều hòa",
      leadParagraph:
        "Khối N01T8 nằm ở lõi khu đô thị Ngoại Giao Đoàn, hưởng chung hạ tầng đường Nguyễn Văn Huyên kéo dài với Starlake nhưng đơn giá thứ cấp mềm hơn khoảng 30–35%.",
      content:
        "Ưu điểm lớn nhất của N01T8 là tính sẵn sàng cao: đã hoàn thiện pháp lý Sổ hồng từng căn, tiện ích chân đế và trường học quốc tế hoạt động ổn định, không phụ thuộc tiến độ xây dựng.\n\nĐiểm cần lưu ý là ngôn ngữ sảnh lễ tân và kính mặt ngoài thuộc thế hệ bàn giao trước năm 2021, đồng thời một số trục căn hướng Tây cần giải pháp rèm cách nhiệt buổi chiều.",
      image:
        "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
      imageAlt: "Hình ảnh tòa Ngoại Giao Đoàn N01T8",
      keyFacts: [
        { label: "Khu đô thị", value: "Ngoại Giao Đoàn (Xuân Tảo)" },
        { label: "Diện tích khu căn hộ", value: "1,1 ha (cụm N01)" },
        { label: "Quy mô chiều cao", value: "34 tầng nổi · 3 tầng hầm" },
        { label: "Mật độ căn/sàn", value: "8 căn/sàn · 4 thang máy" },
        { label: "Pháp lý sở hữu", value: "Sẵn Sổ hồng lâu dài" },
        { label: "Phí quản lý thực tế", value: "10.000 đ/m²/tháng" },
      ],
      highlights: [
        "Công chứng sang tên Sổ hồng ngay, vay thế chấp ngân hàng thuận tiện",
        "Đi bộ 2 phút sang công viên Hồ điều hòa Ngoại Giao Đoàn",
        "Đơn giá 118–145 tr/m² dễ tiếp cận hơn các dự án mới Starlake liền kề",
        "Cộng đồng cư dân đông đúc, thanh khoản cho thuê ổn định 32–40 tr/tháng",
      ],
    },
  },
  {
    id: "ngd-location",
    type: "LOCATION",
    data: {
      tagline: "Giao lộ Nguyễn Văn Huyên kéo dài",
      heading: "Liền kề Công viên Đại Sứ Quán và trục Starlake Tây Hồ Tây",
      description:
        "Tiếp cận trực tiếp trục đường 60m kết nối Phạm Văn Đồng và Võ Chí Công, mất 5 phút tới Hồ Tây.",
      mapConfig: {
        lat: 21.066,
        lng: 105.796,
        zoom: 14.5,
        style: "minimal-light",
        address: "Lô N01T8, Khu Ngoại Giao Đoàn, Xuân Tảo, Hà Nội",
      },
      poiGroups: [
        {
          groupName: "Công viên & Hồ nước",
          items: [
            {
              name: "Công viên Hồ Đại Sứ Quán",
              value: "2",
              unit: "min",
              coordinates: { lat: 21.064, lng: 105.798 },
              highlight: true,
              category: "Công viên & Cảnh quan",
              status: "OPERATIONAL",
            },
            {
              name: "KĐT Starlake Tây Hồ Tây",
              value: "3",
              unit: "min",
              coordinates: { lat: 21.058, lng: 105.792 },
              category: "Trung tâm & Hành chính",
              status: "OPERATIONAL",
            },
          ],
        },
        {
          groupName: "Mua sắm & Giao thông",
          items: [
            {
              name: "Lotte Mall West Lake",
              value: "7",
              unit: "min",
              coordinates: { lat: 21.074, lng: 105.815 },
              category: "Mua sắm & Giải trí",
              status: "OPERATIONAL",
            },
            {
              name: "Sân bay Nội Bài",
              value: "20",
              unit: "min",
              coordinates: { lat: 21.213, lng: 105.804 },
              category: "Hạ tầng kết nối",
              status: "OPERATIONAL",
            },
          ],
        },
      ],
      highlights: [
        {
          title: "Kết nối đa trục",
          content: "Thông thẳng ra đường Võ Chí Công và Vành đai 3 qua Xuân La.",
        },
        {
          title: "Tiện ích đã vận hành",
          content: "Siêu thị, nhà hàng và trường liên cấp ngay dưới khối đế.",
        },
      ],
    },
  },
  {
    id: "ngd-facilities",
    type: "FACILITIES_GRID",
    data: {
      heading: "Tiện ích nội khu đã đi vào vận hành",
      subHeading: "Phù hợp gia đình mua ở thực nhờ hạ tầng trường học và công viên sẵn có.",
      layout: "grid",
      items: [
        {
          id: "ngd-fac-park",
          title: "Công viên hồ Đại Sứ Quán 6 ha",
          description: "Đường dạo bộ quanh hồ điều hòa ngay đối diện sảnh tòa nhà.",
          image: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?q=80&w=1600&auto=format&fit=crop",
          iconName: "Trees",
          category: "Cảnh quan",
        },
        {
          id: "ngd-fac-gym",
          title: "Tổ hợp Gym & Bể bơi bốn mùa",
          description: "Nằm tại tầng dịch vụ khối đế phục vụ cư dân cụm N01.",
          image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
          iconName: "Dumbbell",
          category: "Sức khỏe",
        },
        {
          id: "ngd-fac-retail",
          title: "Khối đế thương mại & Cafe",
          description: "Siêu thị WinMart, nhà thuốc và chuỗi cửa hàng tiện lợi hoạt động từ 2021.",
          image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
          iconName: "Home",
          category: "Tiện ích",
        },
      ],
    },
  },
  {
    id: "ngd-gallery",
    type: "IMAGE_GALLERY",
    data: {
      heading: "Hình ảnh cụm N01 Ngoại Giao Đoàn",
      subHeading: "Toàn cảnh tòa tháp, sảnh cư dân và trục căn 3PN góc nhìn công viên.",
      layout: "grid",
      aspectRatio: "video",
      images: [
        {
          id: "ngd-gal-1",
          url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
          alt: "Toàn cảnh cụm tòa nhà N01T8 Ngoại Giao Đoàn",
          caption: "Mặt đứng khối tháp đã hoàn thiện ổn định",
          category: "Kiến trúc",
        },
        {
          id: "ngd-gal-2",
          url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
          alt: "Phòng khách căn 3PN 122m2 N01T8",
          caption: "Căn hộ đã hoàn thiện nội thất từ chủ nhà cũ",
          category: "Nội thất",
        },
        {
          id: "ngd-gal-3",
          url: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
          alt: "Không gian bếp và bàn ăn căn hộ Ngoại Giao Đoàn",
          caption: "Khu vực bếp thông thoáng đón sáng tự nhiên",
          category: "Nội thất",
        },
        {
          id: "ngd-gal-4",
          url: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?q=80&w=1600&auto=format&fit=crop",
          alt: "Cảnh quan công viên nội khu Ngoại Giao Đoàn",
          caption: "Cảnh quan xanh và lối dạo bộ công viên Đại sứ quán",
          category: "Phong cách sống",
        },
      ],
    },
  },
  {
    id: "ngd-floor-plan",
    type: "FLOOR_PLAN",
    data: {
      tagline: "Mặt bằng điển hình N01T8",
      heading: "Cơ cấu 8 căn/sàn (93 m² – 136 m²)",
      description: "Diện tích thông thủy rộng rãi, phù hợp gia đình nhiều thế hệ ở thực.",
      tabs: [],
      zones: [
        {
          id: "ngd-zone",
          name: "Khối tháp N01T8",
          zoneType: "Đã bàn giao vận hành",
          summary: "34 tầng nổi, 3 tầng hầm đỗ xe liên thông.",
          towers: [
            {
              id: "ngd-tower-t8",
              name: "Tòa N01T8 (Mặt công viên)",
              shortCode: "N01T8",
              floors: "34 tầng nổi · 3 tầng hầm",
              unitsPerFloor: "8 căn/sàn · 4 thang máy",
              handoverStandard: "Bàn giao hoàn thiện cơ bản · Sẵn Sổ hồng",
              plans: [
                {
                  id: "ngd-t8-2pn",
                  title: "Căn hộ 2 phòng ngủ — Trục 93 m²",
                  unitCode: "T8-04",
                  unitType: "2 Phòng ngủ",
                  floorRange: "Tầng 8–26",
                  view: "Nội khu Ngoại Giao Đoàn",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn 2PN 93m2 N01T8",
                    },
                  ],
                  areaNet: "93 m²",
                  areaGross: "101 m²",
                  bedroom: 2,
                  bathroom: 2,
                  direction: "Nam",
                  highlights: ["Sẵn sổ hồng", "Vay thế chấp được 70%", "Phí quản lý thấp"],
                  estimatedPrice: 12_200_000_000,
                  pricePerSqm: 131_000_000,
                  estimatedRentMonthly: 30_000_000,
                },
                {
                  id: "ngd-t8-3pn",
                  title: "Căn hộ 3 phòng ngủ — Căn góc 122 m²",
                  unitCode: "T8-01",
                  unitType: "3 Phòng ngủ",
                  floorRange: "Tầng 12–30",
                  view: "Công viên Đại Sứ Quán & Hồ",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn 3PN 122m2 N01T8",
                    },
                  ],
                  areaNet: "122 m²",
                  areaGross: "133 m²",
                  bedroom: 3,
                  bathroom: 2,
                  direction: "Đông Nam",
                  highlights: ["3 mặt thoáng", "Phòng ngủ master rộng", "Tỷ suất thuê ~4,8%"],
                  estimatedPrice: 16_400_000_000,
                  pricePerSqm: 134_400_000,
                  estimatedRentMonthly: 39_000_000,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: "ngd-timeline",
    type: "TIMELINE_PROGRESS",
    data: {
      heading: "Tình trạng bàn giao & Cấp sổ hồng N01T8",
      subHeading: "Dự án đã hoàn tất 6/6 mốc pháp lý và vận hành ổn định từ 2021.",
      currentStatus: "Đã bàn giao · Đang giao dịch thứ cấp",
      steps: [
        {
          id: "ngd-tl-1",
          date: "2020",
          title: "Nghiệm thu PCCC & Bàn giao căn hộ",
          description: "Cư dân nhận nhà và hoàn thiện nội thất giai đoạn 1.",
          status: "completed",
        },
        {
          id: "ngd-tl-2",
          date: "2021–Hiện tại",
          title: "Hoàn thành cấp Sổ hồng từng căn",
          description: "Giao dịch chuyển nhượng sang tên công chứng trực tiếp.",
          status: "completed",
          image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
        },
      ],
    },
  },
  {
    id: "ngd-pricing",
    type: "PRICING_TABLE",
    data: {
      heading: "Giá chuyển nhượng thực tế cụm N01T8 (T11/2026)",
      subHeading: "Đơn giá chuyển nhượng phụ thuộc tầng, hướng và hiện trạng nội thất chủ cũ để lại.",
      vatNote:
        "Giá giao dịch thứ cấp sẵn Sổ hồng, chưa gồm thuế TNCN 2% và lệ phí trước bạ 0,5% (thỏa thuận hai bên).",
      optimizationGuide: [
        "Quy đổi phần nội thất giữ lại thành chi phí thực tế trước khi so sánh chênh lệch giá/m².",
        "Kiểm tra phí dịch vụ, slot đỗ xe ô tô và lịch sử bảo trì thang máy từng trục căn.",
        "Ưu tiên căn có sẵn Sổ hồng không thế chấp để rút ngắn thời gian công chứng sang tên.",
      ],
      priceList: [
        {
          unitType: "Căn hộ 2 phòng ngủ",
          minPrice: 11_500_000_000,
          maxPrice: 13_200_000_000,
          areaRange: "93–98 m²",
          pricePerSqmRange: "123 – 135 tr/m²",
          optimizationNote: "Sẵn sổ dễ vay · thanh khoản ổn định",
          status: "available",
        },
        {
          unitType: "Căn hộ 3 phòng ngủ góc",
          minPrice: 14_800_000_000,
          maxPrice: 17_800_000_000,
          areaRange: "122–136 m²",
          pricePerSqmRange: "120 – 131 tr/m²",
          optimizationNote: "2 mặt thoáng · đơn giá dễ chịu hơn",
          status: "available",
        },
      ],
    },
  },
  {
    id: "ngd-policy",
    type: "SALES_POLICY",
    data: {
      heading: "Lưu ý pháp lý & Thuế phí khi giao dịch thứ cấp N01T8",
      subHeading: "Người mua thứ cấp đàm phán trực tiếp mức giá trọn gói gồm thuế phí chuyển nhượng.",
      policies: [
        {
          title: "Hỗ trợ vay thế chấp Sổ hồng có sẵn",
          description: "Các ngân hàng thương mại giải ngân trực tiếp theo hợp đồng mua bán chuyển nhượng công chứng.",
          iconName: "BadgePercent",
        },
        {
          title: "Chi phí bảo trì & Sang tên",
          description: "Thuế TNCN 2% và lệ phí trước bạ 0,5% thỏa thuận rõ trong hợp đồng đặt cọc.",
          iconName: "Crown",
        },
      ],
    },
  },
  {
    id: "ngd-financial-lab",
    type: "FINANCIAL_LAB",
    data: {
      tagline: "Stress-Test Căn hộ Đã Bàn Giao",
      heading: "Bài toán vay mua thứ cấp N01T8 (11,5 – 17,8 tỷ)",
      description: "Kiểm tra khả năng tự chủ dòng tiền cho thuê 32–40 triệu/tháng ngay từ tháng đầu nhận nhà.",
      defaultPropertyPrice: 14_500_000_000,
      defaultMonthlyRent: 36_000_000,
      paymentOptions: {
        earlyDiscountPercent: 0,
        gracePeriodMonths: 0,
        maxLtvPercent: 70,
        promoInterestRate: 8.5,
        floatingInterestRate: 10.5,
        loanTermYears: 20,
      },
      riskNotes: [
        "Giao dịch thứ cấp không được miễn lãi 24 tháng nên tiền trả góp bắt đầu ngay từ tháng 1.",
      ],
    },
  },
] satisfies ProjectBlock[];

export const MOCK_NGOAI_GIAO_DOAN_BLOCKS = projectBlocksSchema.parse(
  RAW_MOCK_NGOAI_GIAO_DOAN_BLOCKS,
);

const RAW_MOCK_CELESTINE_BLOCKS = [
  {
    id: "celestine-overview",
    type: "PROJECT_OVERVIEW",
    data: {
      tagline: "300 Võ Chí Công · Phú Thượng, Tây Hồ",
      heading: "Hai tòa tháp căn hộ diện tích lớn kết nối trực tiếp Lotte Mall & Cầu Nhật Tân",
      leadParagraph:
        "Celestine Westlake tọa lạc tại trục huyết mạch 300 Võ Chí Công (Phú Thượng), định vị phân khúc căn hộ gia đình 3PN–4PN diện tích lớn với khoảng sân vườn đệm giảm tiếng ồn đường vành đai.",
      content:
        "Dự án giải quyết bài toán đi lại cực nhanh giữa cụm hành chính Tây Hồ Tây, sân bay Nội Bài (18 phút) và khu mua sắm Lotte Mall West Lake (2 phút).\n\nNgười mua cần kiểm tra thực tế tiêu chuẩn kính cách âm mặt hướng Võ Chí Công và đối chiếu ngân sách 28,5–45 tỷ đồng với quỹ căn sẵn có tại Ciputra hoặc Starlake.",
      image:
        "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
      imageAlt: "Phối cảnh Celestine Westlake Võ Chí Công Tây Hồ",
      keyFacts: [
        { label: "Vị trí dự án", value: "300 Võ Chí Công, Phú Thượng" },
        { label: "Quy mô dự án", value: "2 tòa tháp cao cấp · 3 tầng hầm" },
        { label: "Mật độ căn", value: "216 căn giới hạn" },
        { label: "Cơ cấu diện tích", value: "126 m² – 220 m² (3PN–4PN)" },
        { label: "Pháp lý sở hữu", value: "Lâu dài (Việt Nam) · 50 năm (Nước ngoài)" },
        { label: "Hiện trạng T12/2026", value: "Đang mở bán & hoàn thiện" },
      ],
      highlights: [
        "Khoảng cách chỉ 2 phút tới Lotte Mall West Lake và trục ven Hồ Tây",
        "Đa số căn 3PN–4PN rộng trên 126 m² phù hợp gia đình đa thế hệ",
        "Sảnh tầng hầm kết nối thẳng từ tuyến đường Võ Chí Công",
        "Đủ 5/6 mốc pháp lý bán hàng hình thành trong tương lai",
      ],
    },
  },
  {
    id: "celestine-location",
    type: "LOCATION",
    data: {
      tagline: "Trục đại lộ Võ Chí Công",
      heading: "Cửa ngõ Tây Hồ kết nối Lotte Mall và sân bay Nội Bài",
      description:
        "Vị trí ngay ngã tư Nguyễn Hoàng Tôn – Võ Chí Công, tiếp giáp khu đô thị Ciputra ở phía Bắc và Hồ Tây ở phía Nam.",
      mapConfig: {
        lat: 21.073,
        lng: 105.812,
        zoom: 14.5,
        style: "minimal-light",
        address: "300 Võ Chí Công, Phú Thượng, Tây Hồ, Hà Nội",
      },
      poiGroups: [
        {
          groupName: "Tiện ích & Giao thông",
          items: [
            {
              name: "Lotte Mall West Lake",
              value: "2",
              unit: "min",
              coordinates: { lat: 21.074, lng: 105.815 },
              highlight: true,
              category: "Mua sắm & Giải trí",
              status: "OPERATIONAL",
            },
            {
              name: "Hồ Tây (Vườn hoa Lạc Long Quân)",
              value: "4",
              unit: "min",
              coordinates: { lat: 21.069, lng: 105.814 },
              category: "Công viên & Cảnh quan",
              status: "OPERATIONAL",
            },
            {
              name: "Sân bay Nội Bài",
              value: "18",
              unit: "min",
              coordinates: { lat: 21.213, lng: 105.804 },
              category: "Hạ tầng kết nối",
              status: "OPERATIONAL",
            },
          ],
        },
      ],
      highlights: [
        {
          title: "Lợi thế sân bay",
          content: "Cực kỳ thuận tiện cho chủ doanh nghiệp thường xuyên công tác Nội Bài.",
        },
        {
          title: "Lưu ý tiếng ồn",
          content: "Ưu tiên căn hướng nội khu hoặc tầng cao từ tầng 16 trở lên để giảm âm thanh trục cầu Nhật Tân.",
        },
      ],
    },
  },
  {
    id: "celestine-facilities",
    type: "FACILITIES_GRID",
    data: {
      heading: "Tiện ích nội khu khép kín 2 tòa tháp Celestine",
      subHeading: "Tập trung vào sự riêng tư với vườn cảnh quan đệm xanh và khu wellness trong nhà.",
      layout: "grid",
      items: [
        {
          id: "celestine-fac-1",
          title: "Vườn đệm xanh giảm tiếng ồn",
          description: "Hệ cây xanh đa tầng bao quanh mặt trục đường Võ Chí Công.",
          image: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?q=80&w=1600&auto=format&fit=crop",
          iconName: "Trees",
          category: "Cảnh quan",
        },
        {
          id: "celestine-fac-2",
          title: "Bể bơi nước mặn & Spa",
          description: "Bố trí tại tầng tiện ích riêng cho 216 hộ cư dân.",
          image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
          iconName: "Waves",
          category: "Sức khỏe",
        },
        {
          id: "celestine-fac-3",
          title: "Private Lounge & Thư viện cư dân",
          description: "Không gian làm việc yên tĩnh và đón khách đối tác.",
          image: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=1600&auto=format&fit=crop",
          iconName: "GlassWater",
          category: "Cộng đồng",
        },
      ],
    },
  },
  {
    id: "celestine-gallery",
    type: "IMAGE_GALLERY",
    data: {
      heading: "Không gian kiến trúc Celestine Westlake",
      subHeading: "Hệ kính kịch trần 3 lớp cách âm và thiết kế phòng khách rộng cho căn 3PN–4PN.",
      layout: "grid",
      aspectRatio: "video",
      images: [
        {
          id: "celestine-gal-1",
          url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
          alt: "Phòng khách căn hộ mẫu Celestine Westlake",
          caption: "Phòng khách diện tích lớn mặt kính 3 lớp",
          category: "Nội thất",
        },
        {
          id: "celestine-gal-2",
          url: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
          alt: "Tổng thể 2 tòa tháp Celestine trên đường Võ Chí Công",
          caption: "Hai tháp căn hộ hướng Hồ Tây & sông Hồng",
          category: "Kiến trúc",
        },
        {
          id: "celestine-gal-3",
          url: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
          alt: "Khu vực bếp đảo và bàn ăn Celestine Westlake",
          caption: "Khu bếp hoàn thiện vật liệu tự nhiên tông ấm",
          category: "Nội thất",
        },
        {
          id: "celestine-gal-4",
          url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
          alt: "Không gian sân vườn và khoảng thở cảnh quan Celestine",
          caption: "Khoảng thở sân vườn và tiện ích nội khu riêng tư",
          category: "Phong cách sống",
        },
      ],
    },
  },
  {
    id: "celestine-floor-plan",
    type: "FLOOR_PLAN",
    data: {
      tagline: "Mặt bằng căn hộ diện tích lớn",
      heading: "Cơ cấu trục căn 3PN & 4PN Celestine Westlake",
      description: "Tỷ trọng trên 80% giỏ hàng là căn hộ từ 126 m² trở lên.",
      tabs: [],
      zones: [
        {
          id: "celestine-zone",
          name: "Tổ hợp 2 Tháp Celestine",
          zoneType: "Cao tầng hạng sang",
          summary: "6 căn/sàn, tỷ lệ thang máy cao.",
          towers: [
            {
              id: "celestine-tower-a",
              name: "Tháp Đông — Nhìn Hồ Tây & Cầu Nhật Tân",
              shortCode: "CLW-E",
              floors: "23 tầng nổi · 3 tầng hầm",
              unitsPerFloor: "6 căn/sàn · 4 thang máy",
              handoverStandard: "Kính cách âm 3 lớp · Điều hòa âm trần",
              plans: [
                {
                  id: "celestine-3pn",
                  title: "Căn hộ 3 phòng ngủ — Trục 135 m²",
                  unitCode: "E-02",
                  unitType: "3 Phòng ngủ",
                  floorRange: "Tầng 10–21",
                  view: "Hồ Tây & Vườn nội khu",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn 3PN 135m2 Celestine Westlake",
                    },
                  ],
                  areaNet: "135 m²",
                  areaGross: "147 m²",
                  bedroom: 3,
                  bathroom: 3,
                  direction: "Đông Nam",
                  highlights: ["3 phòng ngủ rộng", "Kính hộp 3 lớp", "2 slot đỗ ô tô định danh"],
                  estimatedPrice: 29_500_000_000,
                  pricePerSqm: 218_500_000,
                  estimatedRentMonthly: 65_000_000,
                },
                {
                  id: "celestine-4pn",
                  title: "Căn hộ 4 phòng ngủ — Góc 188 m²",
                  unitCode: "E-05",
                  unitType: "4 Phòng ngủ",
                  floorRange: "Tầng 15–22",
                  view: "Panorama Hồ Tây & Sông Hồng",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn 4PN 188m2 Celestine Westlake",
                    },
                  ],
                  areaNet: "188 m²",
                  areaGross: "204 m²",
                  bedroom: 4,
                  bathroom: 4,
                  direction: "Đông",
                  highlights: ["Sảnh thang riêng", "Phòng làm việc tách biệt", "Bếp khô & Bếp ướt"],
                  estimatedPrice: 41_800_000_000,
                  pricePerSqm: 222_300_000,
                  estimatedRentMonthly: 92_000_000,
                },
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: "celestine-timeline",
    type: "TIMELINE_PROGRESS",
    data: {
      heading: "Tiến độ xây dựng tại 300 Võ Chí Công",
      subHeading: "Theo dõi các mốc cất nóc, lắp kính cách âm mặt đứng và dự kiến bàn giao 2027.",
      currentStatus: "Đang thi công phần thân hoàn thiện",
      steps: [
        {
          id: "cel-tl-1",
          date: "Quý II/2025",
          title: "Hoàn thành 3 tầng hầm & Nắp hầm",
          description: "Đạt chứng nhận nghiệm thu kết cấu ngầm.",
          status: "completed",
        },
        {
          id: "cel-tl-2",
          date: "T12/2026 (Hiện tại)",
          title: "Thi công phần thân & Thử nghiệm kính cách âm",
          description: "Đang lắp đặt vách kính mẫu hướng đại lộ Võ Chí Công.",
          status: "ongoing",
          image: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
        },
        {
          id: "cel-tl-3",
          date: "Dự kiến Quý IV/2027",
          title: "Bàn giao căn hộ hoàn thiện",
          description: "Hoàn thiện nội khu vườn đệm và vận hành.",
          status: "upcoming",
        },
      ],
    },
  },
  {
    id: "celestine-pricing",
    type: "PRICING_TABLE",
    data: {
      heading: "Khung giá tham khảo Celestine Westlake (T12/2026)",
      subHeading: "Mức giá gồm VAT cho quỹ căn hộ diện tích lớn khu vực Hồ Tây.",
      vatNote:
        "Giá gồm VAT, chưa gồm 2% KPBT và chiết khấu thanh toán chuẩn 6–7% trước VAT.",
      optimizationGuide: [
        "Đối chiếu chiết khấu 6–7% khi không vay với lợi ích ân hạn gốc lãi 0% trong 18 tháng.",
        "Ước tính trước áp lực trả góp sau mốc hết HTLS theo kịch bản lãi suất thả nổi +2–3%.",
        "Với quỹ căn diện tích lớn, ưu tiên hướng tránh nắng Tây để giữ giá trị khai thác ở.",
      ],
      priceList: [
        {
          unitType: "Căn hộ 3 phòng ngủ (126–142 m²)",
          minPrice: 28_500_000_000,
          maxPrice: 33_500_000_000,
          areaRange: "126–142 m²",
          pricePerSqmRange: "225 – 236 tr/m²",
          optimizationNote: "Phù hợp gia đình ở · tận dụng HTLS 18 tháng",
          status: "available",
        },
        {
          unitType: "Căn hộ 4 phòng ngủ (178–220 m²)",
          minPrice: 38_000_000_000,
          maxPrice: 45_000_000_000,
          areaRange: "178–220 m²",
          pricePerSqmRange: "204 – 215 tr/m²",
          optimizationNote: "Đơn giá mềm hơn · cân nhắc chiết khấu TTS",
          status: "booking",
        },
      ],
    },
  },
  {
    id: "celestine-policy",
    type: "SALES_POLICY",
    data: {
      heading: "Chính sách thanh toán & Ân hạn gốc lãi Celestine",
      subHeading: "Áp dụng gói hỗ trợ 65% GTCH ân hạn đến mốc bàn giao dự kiến cuối 2027.",
      policies: [
        {
          title: "Hỗ trợ lãi suất 0% trong 18 tháng",
          description: "Giải ngân 65% GTCH, miễn phí trả nợ trước hạn trong thời gian ưu đãi.",
          iconName: "BadgePercent",
        },
        {
          title: "Chiết khấu thanh toán chuẩn không vay",
          description: "Chiết khấu 6–7% trên giá trước VAT nếu thanh toán bằng vốn tự có.",
          iconName: "TrendingDown",
        },
      ],
    },
  },
  {
    id: "celestine-financial-lab",
    type: "FINANCIAL_LAB",
    data: {
      tagline: "Stress-Test Celestine Westlake",
      heading: "Kiểm tra áp lực lãi vay cho quỹ căn 28,5 – 45 tỷ",
      description: "Ước tính nghĩa vụ trả góp khi hết thời gian HTLS 18 tháng và so sánh với giá thuê 60–90 tr/th.",
      defaultPropertyPrice: 29_500_000_000,
      defaultMonthlyRent: 65_000_000,
      paymentOptions: {
        earlyDiscountPercent: 6.5,
        gracePeriodMonths: 18,
        maxLtvPercent: 65,
        promoInterestRate: 0,
        floatingInterestRate: 10.5,
        loanTermYears: 20,
      },
      riskNotes: [
        "Tổng giá trị căn hộ cao (từ ~29 tỷ) nên khuyến nghị tỷ lệ vốn tự có tối thiểu 45–50%.",
      ],
    },
  },
] satisfies ProjectBlock[];

export const MOCK_CELESTINE_BLOCKS = projectBlocksSchema.parse(
  RAW_MOCK_CELESTINE_BLOCKS,
);
