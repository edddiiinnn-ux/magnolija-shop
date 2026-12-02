(() => {
  const LANGUAGE_KEY="magnolija-language";
  const CURRENCY_KEY="magnolija-currency";
  const RATE_EUR_TO_KM=1.95583;
  const EN={
    announcement:"Carefully selected flowers · Delivery across Bosnia and Herzegovina",
    navProducts:"Shop",navAbout:"Our story",navDelivery:"Delivery",navGallery:"Gallery",navTerms:"Terms of purchase",
    cartButton:"Cart",wishlistButton:"♡ Saved",openCart:"Open cart",
    heroEyebrow:"FLOWERS FOR EVERY STORY",heroTitleFirst:"Small gestures.",heroTitleSecond:"Big emotions.",heroStampFirst:"FLOWERS",heroStampSecond:"BRIGHTEN",heroStampThird:"DAYS",
    heroDescription:"A bouquet that brings a smile, an arrangement to remember, and details that make every moment special.",
    heroButton:"Explore our collection",heroNote:"Every arrangement is prepared with special care.",heroPhotoTag:"With love, Magnolija",
    introEyebrow:"WELCOME TO MAGNOLIJA",introTitleFirst:"Beauty is in",introTitleSecond:"the little details.",
    introText:"From everyday gestures to life's most important moments — find a floral gift that says exactly what you want.",
    productsEyebrow:"SELECTED FOR YOU",productsTitle:"Our collection",productsSideText:"Find your inspiration. We'll take care of the rest.",
    filterAll:"All products",sortDefault:"Recommended",sortPriceAsc:"Price: low to high",sortPriceDesc:"Price: high to low",sortName:"Name A–Z",
    productAddButton:"Add to cart +",productCustomizeButton:"Customize +",productPriceOnRequest:"Price on request",productFeaturedLabel:"Featured",
    noProductsText:"There are currently no products in this category.",wishlistEmpty:"You haven't saved any products yet.",
    deliveryEyebrow:"A SMALL GESTURE, A BIG JOY",deliveryTitleFirst:"Send flowers",deliveryTitleSecond:"wherever love may be.",
    deliveryText:"Delivery across Bosnia and Herzegovina. The delivery price is shown before the order is submitted.",deliveryButton:"Contact us",
    collectionsEyebrow:"INSPIRATION FOR SPECIAL OCCASIONS",collectionsTitle:"Seasonal collections",collectionsIntro:"Thoughtfully selected for important dates and moments.",
    reviewsEyebrow:"KIND WORDS FROM OUR CUSTOMERS",reviewsTitle:"Words that mean the world",reviewsIntro:"Your experience helps others choose the perfect gift.",
    reviewFormTitle:"Share your experience",reviewNameLabel:"Name",reviewProductLabel:"Product",reviewRatingLabel:"Rating",reviewCommentLabel:"Your review",
    reviewSubmitButton:"Submit review",reviewModerationNote:"Reviews are displayed publicly after they have been reviewed.",
    footerTagline:"Flowers that speak for you.",footerFacebookLabel:"Facebook",footerInstagramLabel:"Instagram",footerWhatsappLabel:"WhatsApp",
    cartTitle:"Your shopping bag",cartEmptyTitle:"Your bag is empty",cartEmptyText:"Add one of our arrangements and make someone's day.",
    subtotalLabel:"Subtotal",shippingLabel:"Delivery",grandTotalLabel:"Total to pay on delivery",paymentHeading:"Payment method",
    codLabel:"Cash on delivery – pay when your order arrives",nameLabel:"Full name",namePlaceholder:"Your name",
    addressLabel:"Delivery address",addressPlaceholder:"Street, number, city",phoneLabel:"Phone number",phonePlaceholder:"Phone number",
    dedicationLabel:"A note for the florist",dedicationPlaceholder:"Write a message you'd like us to include…",
    sendOrderButton:"Place order – cash on delivery",checkoutNote:"Cash on delivery: pay in cash when your order arrives. The florist will contact you to confirm.",
    emptyCartAlert:"Your shopping bag is empty.",requiredFieldsAlert:"Please enter your full name, delivery address and phone number.",
    removeItemLabel:"Remove",freeShippingLabel:"Free",priceToConfirmLabel:"Price to be confirmed",
    deliveryScheduleTitle:"Schedule delivery",deliveryDateLabel:"Delivery date",deliverySlotLabel:"Delivery time slot",
    giftDetailsTitle:"Gift details",recipientNameLabel:"Recipient's name (optional)",recipientPhoneLabel:"Recipient's phone (optional)",
    anonymousGiftLabel:"Send anonymously – do not reveal my name to the recipient",giftMessageLabel:"Gift card message",
    couponLabel:"Promotional code",applyCoupon:"Apply code",cardPaymentLabel:"Card payment – coming soon via Monri/WSPay",
    cardPaymentNote:"Card details will be entered on the payment provider's secure page once the service is activated.",
    couponDiscountLabel:"Promotional discount",reviewProductPlaceholder:"Select a product",
    termsPaymentUnavailable:"Online card payments are not available yet.",
    pageWelcome:"WELCOME TO MAGNOLIJA",aboutStoryHeading:"Our story",aboutPromiseHeading:"Our promise",aboutValuesHeading:"What guides us",
    deliveryPageEyebrow:"FROM US TO THE PEOPLE YOU LOVE",deliveryPriceHeading:"Delivery price",deliveryAreaHeading:"Delivery area",
    deliveryStepsHeading:"How to order",termsEyebrow:"IMPORTANT INFORMATION",termsOrdersHeading:"Orders and confirmation",
    termsPaymentHeading:"Payment",termsDeliveryHeading:"Delivery and prices",termsChangesHeading:"Changes and special requests",
    termsContactHeading:"Contact",galleryEyebrow:"INSPIRATION FROM OUR FLORAL WORLD",
    footerAbout:"Our story",footerDelivery:"Delivery",footerTerms:"Terms of purchase",footerGallery:"Gallery",
    pageNoteAbout:"Every arrangement is carefully prepared to make each special moment even more beautiful.",
    analyticsDisclosure:"For visit measurement, we use a random session identifier stored in browser memory, without advertising cookies or IP addresses in our analytics database.",
    adminLink:"Administration",contactButton:"Contact us",
    categoryBouquets:"Bouquets",categoryBoxes:"Flower boxes",categoryArrangements:"Arrangements",
    reviewPending:"Your review has been received and will appear after approval.",
    emptyReview:"Be the first to share a review.",collectionEmpty:"New seasonal collections are coming soon.",
    dateChecking:"Checking available delivery times…",dateAvailable:"Only available delivery slots are shown. Your slot is confirmed after the order is submitted.",
    dateNone:"There are no available delivery slots on this date. Please choose another date.",
    chooseDate:"Please select a delivery date and time.",checkingOrder:"Checking prices and delivery availability…",
    orderSuccess:"Your order has been recorded. Order number: ",orderWhatsapp:"WhatsApp is open so you can send the order to the florist.",
    loyaltyEarned:"Loyalty points earned after completion: ",unknownPrice:"Price to be confirmed",
    invalidCoupon:"Please enter a promotional code.",checkingCoupon:"Checking code…",couponAccepted:"Code accepted. You save: ",
    cartChanged:"Your bag has changed. Please check your promotional code again.",
    emptyProductCategory:"There are no products in this category yet.",productOption:"Choose an option",
    starsExcellent:"Excellent",starsVeryGood:"Very good",starsGood:"Good",starsFair:"Fair",starsPoor:"Poor",
    addExtras:"Add extras",addToCart:"Add to bag",chooseVariant:"Choose size / option",close:"Close",couponPlaceholder:"Enter promo code",couponUnknownPrice:"Please confirm all product prices before applying a promo code.",customizeProduct:"Customize product",deliverySlotPlaceholder:"Choose a delivery time",emailPlaceholder:"your@email.com",extrasLabel:"Extras",giftMessagePlaceholder:"Message for the gift card",magnolijaCustomer:"Magnolija customer",points:"points",quantity:"Quantity",recipientNamePlaceholder:"Name of the recipient",recipientPhonePlaceholder:"Recipient phone number",reviewPlaceholder:"Tell us about your experience…",sendingReview:"Submitting your review…",seoDescription:"Flowers, bouquets and arrangements for special moments. Delivery throughout Bosnia and Herzegovina.",seoTitle:"Cvjećara Magnolija | Flowers for special moments",specialCollection:"SPECIAL COLLECTION",variantLabel:"Option",viewCollection:"View collection",
    emailLabel:"E-mail (optional)",deliveryDateLabel:"Delivery date",deliverySlotLabel:"Delivery time",couponDiscountLabel:"Promotional discount",cardPaymentLabel:"Card payment – coming soon via Monri/WSPay",deliveryPageEyebrow:"FROM US TO THE PEOPLE YOU LOVE",galleryEyebrow:"INSPIRATION FROM OUR FLORAL WORLD",currencyDisplayNote:"EUR prices are for display only; orders are recorded in KM."
  };
  const read=(key,fallback)=>{try{return localStorage.getItem(key)||fallback;}catch{return fallback;}};
  let language=read(LANGUAGE_KEY,"bs")==="en"?"en":"bs";
  let currency=read(CURRENCY_KEY,"KM")==="EUR"?"EUR":"KM";
  const text=(key,fallback="")=>language==="en"?(EN[key]||fallback):fallback;
  const format=(amountKM)=>{
    const amount=Number(amountKM)||0;
    const value=currency==="EUR"?amount/RATE_EUR_TO_KM:amount;
    const locale=language==="en"?"en-IE":"bs-BA";
    return new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2}).format(value)+(currency==="EUR"?" €":" KM");
  };
  const formatKM=(amount)=>new Intl.NumberFormat("bs-BA",{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(amount)||0)+" KM";
  function emit(){
    document.documentElement.lang=language;
    document.querySelectorAll("#languageSelect").forEach(select=>select.value=language);
    document.querySelectorAll("#currencySelect").forEach(select=>select.value=currency);
    document.dispatchEvent(new CustomEvent("magnolija:preferences-change",{detail:{language,currency}}));
  }
  function setLanguage(value){
    language=value==="en"?"en":"bs";
    try{localStorage.setItem(LANGUAGE_KEY,language);}catch{}
    emit();
  }
  function setCurrency(value){
    currency=value==="EUR"?"EUR":"KM";
    try{localStorage.setItem(CURRENCY_KEY,currency);}catch{}
    emit();
  }
  document.addEventListener("change",event=>{
    if(event.target.matches("#languageSelect"))setLanguage(event.target.value);
    if(event.target.matches("#currencySelect"))setCurrency(event.target.value);
  });
  window.MagnolijaPrefs={
    getLanguage:()=>language,getCurrency:()=>currency,
    setLanguage,setCurrency,text,format,formatKM,
    exchangeRate:RATE_EUR_TO_KM
  };
  emit();
})();