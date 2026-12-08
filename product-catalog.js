(() => {
  const products = {
    dokdo: {
      brand: "라운드랩", name: "1025 독도 로션", role: "가벼운 로션 · 글리세린, 판테놀, 히알루론산",
      source: "https://roundlab.com/products/1025-dokdo-lotion",
    },
    oat: {
      brand: "퓨리토 서울", name: "오트인 카밍 젤 크림", role: "가볍게 마무리되는 젤 크림 · 스쿠알란, 판테놀",
      source: "https://purito.com/product/oat-in-calming-gel-cream/",
    },
    redBean: {
      brand: "조선미녀", name: "레드빈 워터 젤", role: "가벼운 젤 보습제 · 팥 추출물, 펩타이드",
      source: "https://beautyofjoseon.com/products/red-bean-water-gel",
    },
    birch: {
      brand: "라운드랩", name: "자작나무 수분크림", role: "가벼운 크림 · 자작나무 수액, 판테놀, 호호바 에스터",
      source: "https://roundlab.com/products/birch-moisturizing-cream",
    },
    soonjung: {
      brand: "에뛰드", name: "순정 2x 베리어 인텐시브 크림", role: "크림 · 해바라기씨오일, 판테놀, 마데카소사이드",
      source: "https://int.etude.com/shop/category/skin-care/skin-care-all/soonjung-2x-barrier-intensive-cream-60ml/",
    },
  };

  // The order reflects the criterion being compared, not measured efficacy on a visitor's skin.
  const comparisons = {
    "wear-and-comfort": [
      ["dokdo", "공식 안내에서 가벼운 로션 제형과 보습 유지 방향을 모두 확인할 수 있어요. 바른 직후와 몇 시간 뒤의 느낌을 따로 비교하기 좋은 후보예요."],
      ["birch", "가볍게 발리는 크림으로 안내되는 제품이에요. 로션과 제형을 달리했을 때 사용감과 이후의 편안함이 어떻게 달라지는지 비교해 보세요."],
      ["oat", "끈적임이 적은 젤 크림으로 안내되는 제품이에요. 가벼운 마무리감을 먼저 보고, 보습이 충분히 남는지는 별도로 확인해 보세요."],
    ],
    "zones-and-time": [
      ["redBean", "가벼운 젤 제형이에요. 번들거림이 신경 쓰이는 부위에서 마무리감을 비교할 후보로 볼 수 있어요."],
      ["dokdo", "젤과 비교할 수 있는 가벼운 로션이에요. 같은 시각에 부위별로 남는 사용감을 살펴보세요."],
      ["birch", "앞선 젤이나 로션과 제형이 다른 가벼운 크림이에요. 당김이 느껴지는 부위에 어떤 마무리가 편한지 비교해 보세요."],
    ],
    "texture-and-ingredients": [
      ["oat", "공식 전성분표에 귀리씨수와 스쿠알란이 기재된 젤 크림이에요. 다른 젤 제형과 성분 구성을 나란히 비교할 수 있어요."],
      ["redBean", "젤 제형이라는 공통점이 있지만 제조사가 소개하는 주요 성분은 팥 추출물과 펩타이드예요. 사용감과 성분을 따로 비교해 보세요."],
    ],
    "dryness-and-wear": [
      ["birch", "공식 안내에서 가벼운 크림 제형을 확인할 수 있어요. 바른 직후보다 시간이 지난 뒤 편안한지에 초점을 맞춰 비교해 보세요."],
      ["soonjung", "해바라기씨오일이 기재된 크림이에요. 로션과 다른 제형이 피부에 남기는 느낌을 비교하는 후보로 살펴보세요."],
      ["dokdo", "가벼운 로션을 비교 기준으로 삼으면 크림과 발림성, 시간이 지나며 남는 느낌을 따로 살펴볼 수 있어요."],
    ],
    "shine-and-finish": [
      ["redBean", "공식 안내에서 가벼운 젤 제형을 확인할 수 있어요. 양을 비슷하게 맞춘 뒤 마무리감을 비교해 보세요."],
      ["oat", "가볍고 끈적임이 적은 제형으로 소개돼요. 같은 젤 계열에서 바를 때와 시간이 지난 뒤의 느낌을 비교할 수 있어요."],
    ],
  };

  const levels = ["가장 추천", "추천", "고려"];
  document.addEventListener("truvie:catalog-fallback", event => {
    const { criteria, respondWith } = event.detail;
    const id = criteria.discoveredPerspective?.id;
    if (!Object.hasOwn(comparisons, id)) return;
    respondWith(comparisons[id].map(([key, reason], index) => ({
      ...products[key], reason, priority: levels[index],
    })));
  });
})();
