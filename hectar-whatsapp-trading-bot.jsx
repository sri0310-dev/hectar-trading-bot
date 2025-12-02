import React, { useState, useRef, useEffect } from 'react';

// Commodity knowledge base - what an experienced broker knows
const COMMODITY_SPECS = {
  rcn: {
    name: 'Raw Cashew Nuts',
    code: 'RCN',
    origins: ['Ghana', 'Ivory Coast', 'Tanzania', 'Mozambique', 'Benin', 'Guinea-Bissau', 'Nigeria'],
    qualityParams: {
      outturn: { label: 'Outturn (lbs)', common: [44, 46, 48, 50, 52], unit: 'lbs', description: 'Kernel Recovery Rate', allowFreeText: true },
      count: { label: 'Nut Count', common: [180, 190, 200, 210, 220, 230], unit: 'nuts/kg', description: 'Number of nuts per kilogram' },
      moisture: { label: 'Moisture', default: '10% max', unit: '%', standardSpecs: ['Moisture: 10% max', 'Defective: 8% max'] },
      defective: { label: 'Defective', default: '8% max', unit: '%' }
    },
    incoterms: ['CFR Tuticorin', 'CFR Cochin', 'CFR Nhava Sheva', 'CFR Jebel Ali', 'FOB Origin'],
    lotSize: 19,
    lotUnit: 'MT',
    currency: 'USD',
    priceUnit: 'USD/MT',
    cropYear: [2024, 2025],
    shipmentWindows: ['Feb 2026', 'Mar 2026', 'Apr 2026', 'May 2026'],
    currentMarket: { bid: 1265, ask: 1295, fair: 1280 }
  },
  sesame: {
    name: 'Sesame Seeds',
    code: 'SESAME',
    origins: ['Sudan', 'Nigeria', 'Ethiopia', 'Tanzania', 'Burkina Faso'],
    qualityParams: {
      purity: { label: 'Purity', common: [99, 99.5, 99.9], unit: '%', description: 'Seed purity percentage' },
      ffa: { label: 'FFA (Free Fatty Acid)', common: [1, 2, 3], unit: '% max', description: 'Maximum free fatty acid' },
      moisture: { label: 'Moisture', default: '6% max', unit: '%', standardSpecs: ['Moisture: 6% max'] },
      oil: { label: 'Oil Content', common: [48, 50, 52, 54], unit: '% min', description: 'Minimum oil content' }
    },
    varieties: ['Whitish', 'Natural', 'Hulled', 'Black'],
    incoterms: ['FOB Port Sudan', 'CFR India', 'CFR China', 'FOB Lagos'],
    lotSize: 25,
    lotUnit: 'MT',
    currency: 'USD',
    priceUnit: 'USD/MT',
    cropYear: [2024, 2025],
    shipmentWindows: ['Mar 2026', 'Apr 2026', 'May 2026', 'Jun 2026'],
    currentMarket: { bid: 1450, ask: 1520, fair: 1485 }
  },
  rice: {
    name: 'Rice',
    code: 'RICE',
    origins: ['India', 'Thailand', 'Vietnam', 'Pakistan', 'Myanmar'],
    qualityParams: {
      broken: { label: 'Broken %', common: [5, 10, 15, 25, 100], unit: '%', description: 'Percentage of broken grains' },
      sortex: { label: 'Sortex', common: ['Single', 'Double'], description: 'Sorting passes' },
      moisture: { label: 'Moisture', default: '14% max', unit: '%', standardSpecs: ['Moisture: 14% max'] }
    },
    varieties: ['Basmati', 'Non-Basmati', 'Parboiled', 'Raw'],
    incoterms: ['FOB India', 'CFR Africa', 'CFR Middle East'],
    lotSize: 50,
    lotUnit: 'MT',
    currency: 'USD',
    priceUnit: 'USD/MT',
    cropYear: [2024, 2025],
    shipmentWindows: ['Feb 2026', 'Mar 2026', 'Apr 2026'],
    currentMarket: { bid: 520, ask: 545, fair: 532 }
  },
  pulses: {
    name: 'Pulses',
    code: 'PULSES',
    origins: ['Myanmar', 'Australia', 'Canada', 'Tanzania', 'Mozambique'],
    qualityParams: {
      splits: { label: 'Splits', common: [1, 2, 3, 5], unit: '% max' },
      moisture: { label: 'Moisture', default: '14% max', unit: '%', standardSpecs: ['Moisture: 14% max', 'Admixture: 2% max'] },
      admixture: { label: 'Admixture', default: '2% max', unit: '%' }
    },
    varieties: ['Pigeon Peas (Toor)', 'Chickpeas', 'Green Gram (Moong)', 'Black Gram (Urad)', 'Lentils'],
    incoterms: ['CFR India', 'FOB Origin'],
    lotSize: 25,
    lotUnit: 'MT',
    currency: 'USD',
    priceUnit: 'USD/MT',
    cropYear: [2024, 2025],
    shipmentWindows: ['Feb 2026', 'Mar 2026', 'Apr 2026', 'May 2026'],
    currentMarket: { bid: 890, ask: 920, fair: 905 }
  }
};

// Conversation states
const STATES = {
  GREETING: 'greeting',
  SELECT_ACTION: 'select_action',
  SELECT_COMMODITY: 'select_commodity',
  COLLECT_ORIGIN: 'collect_origin',
  COLLECT_CROP_YEAR: 'collect_crop_year',
  COLLECT_QUALITY: 'collect_quality',
  COLLECT_QUALITY_DETAIL: 'collect_quality_detail',
  COLLECT_VARIETY: 'collect_variety',
  COLLECT_INCOTERM: 'collect_incoterm',
  COLLECT_SHIPMENT: 'collect_shipment',
  COLLECT_QUANTITY: 'collect_quantity',
  COLLECT_PRICE: 'collect_price',
  REVIEW_CONTRACT: 'review_contract',
  CONFIRM_DRAFT: 'confirm_draft',
  SIGN_CONTRACT: 'sign_contract',
  COMPLETE: 'complete'
};

const HectarBot = () => {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [conversationState, setConversationState] = useState(STATES.GREETING);
  const [tradeDetails, setTradeDetails] = useState({
    action: null, // 'buy' or 'sell'
    commodity: null,
    origin: null,
    cropYear: null,
    quality: {},
    variety: null,
    incoterm: null,
    shipmentWindow: null,
    quantity: null,
    price: null
  });
  const [currentQualityIndex, setCurrentQualityIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const hasInitializedRef = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Initial greeting - prevent duplicate messages in StrictMode
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;
    
    setTimeout(() => {
      addBotMessage(
        `Welcome to Hectar. Let's optimise your trade execution. What would you like to do today?`,
        [
          { label: '📥 Buy (Place a Bid)', value: 'buy' },
          { label: '📤 Sell (List an Offer)', value: 'sell' },
          { label: '📊 Check Market Prices', value: 'prices' }
        ]
      );
      setConversationState(STATES.SELECT_ACTION);
    }, 500);
  }, []);

  const addBotMessage = (text, quickReplies = null, isContract = false, contractData = null) => {
    setIsTyping(true);
    setTimeout(() => {
      setMessages(prev => [...prev, { 
        type: 'bot', 
        text, 
        quickReplies,
        isContract,
        contractData,
        timestamp: new Date() 
      }]);
      setIsTyping(false);
    }, 800 + Math.random() * 400);
  };

  const addUserMessage = (text) => {
    setMessages(prev => [...prev, { type: 'user', text, timestamp: new Date() }]);
  };

  const generateInstrumentId = () => {
    const spec = COMMODITY_SPECS[tradeDetails.commodity];
    const originCode = tradeDetails.origin.substring(0, 3).toUpperCase();
    const quality = Object.values(tradeDetails.quality).join('/');
    const incoCode = tradeDetails.incoterm.split(' ')[0];
    const destCode = tradeDetails.incoterm.includes('Tuticorin') ? 'TUT' : 
                     tradeDetails.incoterm.includes('Cochin') ? 'COC' :
                     tradeDetails.incoterm.includes('Sudan') ? 'PSD' : 'DST';
    const shipMonth = tradeDetails.shipmentWindow.replace(' ', '').substring(0, 3).toUpperCase() + 
                      tradeDetails.shipmentWindow.slice(-2);
    
    return `${spec.code}-${originCode}-${quality}-${incoCode}-${destCode}-${shipMonth}`;
  };

  const handleQuickReply = (value) => {
    processInput(value);
  };

  const processInput = (input) => {
    const lowerInput = input.toLowerCase().trim();
    addUserMessage(input);

    switch (conversationState) {
      case STATES.SELECT_ACTION:
        handleActionSelection(lowerInput);
        break;
      case STATES.SELECT_COMMODITY:
        handleCommoditySelection(lowerInput);
        break;
      case STATES.COLLECT_ORIGIN:
        handleOriginSelection(lowerInput, input);
        break;
      case STATES.COLLECT_CROP_YEAR:
        handleCropYearSelection(lowerInput);
        break;
      case STATES.COLLECT_VARIETY:
        handleVarietySelection(input);
        break;
      case STATES.COLLECT_QUALITY_DETAIL:
        handleQualityDetail(input);
        break;
      case STATES.COLLECT_INCOTERM:
        handleIncotermSelection(input);
        break;
      case STATES.COLLECT_SHIPMENT:
        handleShipmentSelection(input);
        break;
      case STATES.COLLECT_QUANTITY:
        handleQuantityInput(input);
        break;
      case STATES.COLLECT_PRICE:
        handlePriceInput(input);
        break;
      case STATES.CONFIRM_DRAFT:
        handleDraftConfirmation(lowerInput);
        break;
      case STATES.SIGN_CONTRACT:
        handleSignature(lowerInput);
        break;
      default:
        addBotMessage("I didn't quite catch that. Let me help you get started.", [
          { label: '📥 Buy (Place a Bid)', value: 'buy' },
          { label: '📤 Sell (List an Offer)', value: 'sell' }
        ]);
        setConversationState(STATES.SELECT_ACTION);
    }
  };

  const handleActionSelection = (input) => {
    if (input.includes('buy') || input.includes('bid') || input === '📥 buy (place a bid)') {
      setTradeDetails(prev => ({ ...prev, action: 'buy' }));
      addBotMessage(
        `Great, you want to place a BID 📥

What commodity are you looking to buy?`,
        [
          { label: '🥜 RCN (Raw Cashew Nuts)', value: 'rcn' },
          { label: '🌾 Sesame', value: 'sesame' },
          { label: '🍚 Rice', value: 'rice' },
          { label: '🫘 Pulses', value: 'pulses' }
        ]
      );
      setConversationState(STATES.SELECT_COMMODITY);
    } else if (input.includes('sell') || input.includes('offer') || input.includes('ask')) {
      setTradeDetails(prev => ({ ...prev, action: 'sell' }));
      addBotMessage(
        `Great, you want to list an OFFER 📤

What commodity are you selling?`,
        [
          { label: '🥜 RCN (Raw Cashew Nuts)', value: 'rcn' },
          { label: '🌾 Sesame', value: 'sesame' },
          { label: '🍚 Rice', value: 'rice' },
          { label: '🫘 Pulses', value: 'pulses' }
        ]
      );
      setConversationState(STATES.SELECT_COMMODITY);
    } else if (input.includes('price') || input.includes('market')) {
      addBotMessage(
        `📊 Current Market Prices

🥜 RCN Ghana 48/220:
   Bid: $1,265  |  Ask: $1,295  |  Fair: $1,280

🌾 Sesame Sudan 99.5%:
   Bid: $1,450  |  Ask: $1,520  |  Fair: $1,485

🍚 Rice India 5% Broken:
   Bid: $520  |  Ask: $545  |  Fair: $532

🫘 Toor Dal Myanmar:
   Bid: $890  |  Ask: $920  |  Fair: $905

Would you like to trade?`,
        [
          { label: '📥 Place a Bid', value: 'buy' },
          { label: '📤 List an Offer', value: 'sell' }
        ]
      );
    } else {
      addBotMessage(
        `I understand you want to trade. Just to be clear:`,
        [
          { label: '📥 Buy (Place a Bid)', value: 'buy' },
          { label: '📤 Sell (List an Offer)', value: 'sell' },
          { label: '📊 Check Prices', value: 'prices' }
        ]
      );
    }
  };

  const handleCommoditySelection = (input) => {
    let commodity = null;
    
    if (input.includes('rcn') || input.includes('cashew') || input.includes('nuts')) {
      commodity = 'rcn';
    } else if (input.includes('sesame')) {
      commodity = 'sesame';
    } else if (input.includes('rice')) {
      commodity = 'rice';
    } else if (input.includes('pulse') || input.includes('toor') || input.includes('dal')) {
      commodity = 'pulses';
    }

    if (commodity) {
      const spec = COMMODITY_SPECS[commodity];
      setTradeDetails(prev => ({ ...prev, commodity }));
      
      addBotMessage(
        `${spec.name} — good choice! 👍

Now, which origin are you ${tradeDetails.action === 'buy' ? 'looking for' : 'offering'}?`,
        spec.origins.slice(0, 4).map(o => ({ label: o, value: o.toLowerCase() }))
      );
      setConversationState(STATES.COLLECT_ORIGIN);
    } else {
      addBotMessage(
        `I specialize in these commodities:`,
        [
          { label: '🥜 RCN', value: 'rcn' },
          { label: '🌾 Sesame', value: 'sesame' },
          { label: '🍚 Rice', value: 'rice' },
          { label: '🫘 Pulses', value: 'pulses' }
        ]
      );
    }
  };

  const handleOriginSelection = (lowerInput, originalInput) => {
    const spec = COMMODITY_SPECS[tradeDetails.commodity];
    const matchedOrigin = spec.origins.find(o => 
      lowerInput.includes(o.toLowerCase()) || o.toLowerCase().includes(lowerInput)
    );

    if (matchedOrigin) {
      setTradeDetails(prev => ({ ...prev, origin: matchedOrigin }));
      
      addBotMessage(
        `${matchedOrigin} origin confirmed ✓

What crop year?`,
        spec.cropYear.map(y => ({ label: `Crop ${y}`, value: y.toString() }))
      );
      setConversationState(STATES.COLLECT_CROP_YEAR);
    } else {
      addBotMessage(
        `For ${spec.name}, we trade these origins:`,
        spec.origins.slice(0, 5).map(o => ({ label: o, value: o.toLowerCase() }))
      );
    }
  };

  const handleCropYearSelection = (input) => {
    const spec = COMMODITY_SPECS[tradeDetails.commodity];
    const year = spec.cropYear.find(y => input.includes(y.toString()));

    if (year) {
      setTradeDetails(prev => ({ ...prev, cropYear: year }));
      
      // Check if commodity has varieties
      if (spec.varieties) {
        addBotMessage(
          `Crop ${year} ✓

What variety/type?`,
          spec.varieties.slice(0, 4).map(v => ({ label: v, value: v }))
        );
        setConversationState(STATES.COLLECT_VARIETY);
      } else {
        // Go to quality parameters
        startQualityCollection(spec);
      }
    } else {
      addBotMessage(
        `Please select a crop year:`,
        spec.cropYear.map(y => ({ label: `Crop ${y}`, value: y.toString() }))
      );
    }
  };

  const handleVarietySelection = (input) => {
    const spec = COMMODITY_SPECS[tradeDetails.commodity];
    const matchedVariety = spec.varieties?.find(v => 
      input.toLowerCase().includes(v.toLowerCase()) || v.toLowerCase().includes(input.toLowerCase())
    );

    if (matchedVariety) {
      setTradeDetails(prev => ({ ...prev, variety: matchedVariety }));
      startQualityCollection(spec);
    } else {
      addBotMessage(
        `Please select a variety:`,
        spec.varieties.map(v => ({ label: v, value: v }))
      );
    }
  };

  const startQualityCollection = (spec) => {
    const qualityParams = Object.entries(spec.qualityParams);
    const firstParam = qualityParams[0];
    const [key, param] = firstParam;

    if (param.common) {
      const quickReplies = param.common.slice(0, 4).map(v => ({ 
        label: `${v}${param.unit ? ' ' + param.unit : ''}`, 
        value: v.toString() 
      }));
      
      // If outturn allows free text, add a custom option
      if (param.allowFreeText) {
        quickReplies.push({ label: 'Enter custom value', value: 'custom' });
      }
      
      addBotMessage(
        `Now for quality specs 📋

${param.label}${param.description ? ` (${param.description})` : ''}:`,
        quickReplies
      );
    } else {
      // For standard specs, list all standard specifications first
      if (param.standardSpecs) {
        const standardText = param.standardSpecs.join('\n• ');
        addBotMessage(
          `Standard specifications:
• ${standardText}

Accept standard specs or specify different?`,
          [
            { label: '✅ Accept standard', value: 'accept_standard' },
            { label: '✏️ Specify different', value: 'custom' }
          ]
        );
      } else {
        addBotMessage(
          `${param.label}: Standard is ${param.default}. Is this acceptable?`,
          [
            { label: `Yes, ${param.default}`, value: param.default },
            { label: 'Specify different', value: 'custom' }
          ]
        );
      }
    }
    setCurrentQualityIndex(0);
    setConversationState(STATES.COLLECT_QUALITY_DETAIL);
  };

  const handleQualityDetail = (input) => {
    const spec = COMMODITY_SPECS[tradeDetails.commodity];
    const qualityParams = Object.entries(spec.qualityParams);
    const [currentKey, currentParam] = qualityParams[currentQualityIndex];

    // Handle custom input for outturn or other free text fields
    if (input === 'custom' && currentParam.allowFreeText) {
      addBotMessage(
        `Please enter your custom ${currentParam.label} value:`,
        []
      );
      // Stay in same state to wait for free text input
      return;
    }

    // Handle standard specs acceptance
    if (input === 'accept_standard' && currentParam.standardSpecs) {
      // Accept all standard specs
      const standardValues = {};
      qualityParams.forEach(([k, p]) => {
        if (p.default) {
          standardValues[k] = p.default;
        }
      });
      setTradeDetails(prev => ({
        ...prev,
        quality: { ...prev.quality, ...standardValues }
      }));
      
      // Move to incoterm
      addBotMessage(
        `Standard specifications accepted ✓

Now, delivery terms (Incoterm):`,
        spec.incoterms.slice(0, 4).map(i => ({ label: i, value: i }))
      );
      setConversationState(STATES.COLLECT_INCOTERM);
      return;
    }

    // Handle custom spec input
    if (input === 'custom' && !currentParam.allowFreeText) {
      addBotMessage(
        `Please specify your ${currentParam.label} requirement:`,
        []
      );
      return;
    }

    // Save current quality value
    let value = input;
    // Only try to match against common values if free text is not allowed
    if (currentParam.common && !currentParam.allowFreeText) {
      const matchedValue = currentParam.common.find(v => 
        input.includes(v.toString())
      );
      value = matchedValue || input;
    }
    // If allowFreeText is true, accept any input as-is

    setTradeDetails(prev => ({
      ...prev,
      quality: { ...prev.quality, [currentKey]: value }
    }));

    // Move to next quality param or next phase
    const nextIndex = currentQualityIndex + 1;
    
    if (nextIndex < qualityParams.length) {
      const [nextKey, nextParam] = qualityParams[nextIndex];
      
      if (nextParam.common) {
        const quickReplies = nextParam.common.slice(0, 4).map(v => ({ 
          label: `${v}${nextParam.unit ? ' ' + nextParam.unit : ''}`, 
          value: v.toString() 
        }));
        
        if (nextParam.allowFreeText) {
          quickReplies.push({ label: 'Enter custom value', value: 'custom' });
        }
        
        addBotMessage(
          `${currentParam.label}: ${value} ✓

${nextParam.label}${nextParam.description ? ` (${nextParam.description})` : ''}:`,
          quickReplies
        );
      } else {
        // For standard specs, list all standard specifications first
        if (nextParam.standardSpecs) {
          const standardText = nextParam.standardSpecs.join('\n• ');
          addBotMessage(
            `${currentParam.label}: ${value} ✓

Standard specifications:
• ${standardText}

Accept standard specs or specify different?`,
            [
              { label: '✅ Accept standard', value: 'accept_standard' },
              { label: '✏️ Specify different', value: 'custom' }
            ]
          );
        } else {
          addBotMessage(
            `${currentParam.label}: ${value} ✓

${nextParam.label}: Standard is ${nextParam.default}`,
            [
              { label: `Accept ${nextParam.default}`, value: nextParam.default },
              { label: 'Different spec', value: 'custom' }
            ]
          );
        }
      }
      setCurrentQualityIndex(nextIndex);
    } else {
      // All quality params collected, move to incoterm
      addBotMessage(
        `Quality specs complete ✓

Now, delivery terms (Incoterm):`,
        spec.incoterms.slice(0, 4).map(i => ({ label: i, value: i }))
      );
      setConversationState(STATES.COLLECT_INCOTERM);
    }
  };

  const handleIncotermSelection = (input) => {
    const spec = COMMODITY_SPECS[tradeDetails.commodity];
    const matchedIncoterm = spec.incoterms.find(i => 
      input.toLowerCase().includes(i.toLowerCase().split(' ')[0]) ||
      i.toLowerCase().includes(input.toLowerCase())
    );

    if (matchedIncoterm || input.length > 3) {
      const incoterm = matchedIncoterm || input;
      setTradeDetails(prev => ({ ...prev, incoterm }));
      
      // Generate shipment windows with immediate delivery and next month
      const now = new Date();
      const currentMonth = now.toLocaleString('en-US', { month: 'short' });
      const currentYear = now.getFullYear();
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      const nextMonthStr = nextMonth.toLocaleString('en-US', { month: 'short' });
      const nextMonthYear = nextMonth.getFullYear();
      
      const shipmentOptions = [
        { label: 'Immediate Delivery', value: 'Immediate Delivery' },
        { label: `${nextMonthStr} ${nextMonthYear}`, value: `${nextMonthStr} ${nextMonthYear}` },
        ...spec.shipmentWindows.map(w => ({ label: w, value: w }))
      ];
      
      addBotMessage(
        `${incoterm} ✓

Shipment window:`,
        shipmentOptions
      );
      setConversationState(STATES.COLLECT_SHIPMENT);
    } else {
      addBotMessage(
        `Available delivery terms:`,
        spec.incoterms.map(i => ({ label: i, value: i }))
      );
    }
  };

  const handleShipmentSelection = (input) => {
    const spec = COMMODITY_SPECS[tradeDetails.commodity];
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const nextMonthStr = nextMonth.toLocaleString('en-US', { month: 'short' });
    const nextMonthYear = nextMonth.getFullYear();
    
    const allWindows = [
      'Immediate Delivery',
      `${nextMonthStr} ${nextMonthYear}`,
      ...spec.shipmentWindows
    ];
    
    const matchedWindow = allWindows.find(w => 
      input.toLowerCase().includes(w.toLowerCase().split(' ')[0].toLowerCase()) ||
      input.toLowerCase().includes('immediate') ||
      input.includes(w.split(' ')[1]) ||
      (w.includes('Immediate') && input.toLowerCase().includes('immediate'))
    );

    if (matchedWindow || input.includes('202') || input.toLowerCase().includes('immediate')) {
      const window = matchedWindow || input;
      setTradeDetails(prev => ({ ...prev, shipmentWindow: window }));
      
      // Generate 25MT increment suggestions
      const quantityOptions = [
        { label: '25 MT', value: '25' },
        { label: '50 MT', value: '50' },
        { label: '75 MT', value: '75' },
        { label: '100 MT', value: '100' },
        { label: '125 MT', value: '125' },
        { label: '250 MT', value: '250' }
      ];
      
      addBotMessage(
        `${window} ✓

How many metric tons do you want to ${tradeDetails.action === 'buy' ? 'buy' : 'sell'}?

ℹ️ Standard container loadability: 25 MT (1x20")`,
        quantityOptions
      );
      setConversationState(STATES.COLLECT_QUANTITY);
    } else {
      const shipmentOptions = [
        { label: 'Immediate Delivery', value: 'Immediate Delivery' },
        { label: `${nextMonthStr} ${nextMonthYear}`, value: `${nextMonthStr} ${nextMonthYear}` },
        ...spec.shipmentWindows.map(w => ({ label: w, value: w }))
      ];
      addBotMessage(
        `Select shipment period:`,
        shipmentOptions
      );
    }
  };

  const handleQuantityInput = (input) => {
    const spec = COMMODITY_SPECS[tradeDetails.commodity];
    // Extract number from input (handles "25 MT", "25MT", "25", etc.)
    const quantity = parseFloat(input.replace(/[^0-9.]/g, ''));

    if (quantity && quantity > 0) {
      setTradeDetails(prev => ({ ...prev, quantity }));
      
      // Check if market data is available
      const hasMarketDepth = spec.currentMarket && 
                            (spec.currentMarket.bid || spec.currentMarket.ask || spec.currentMarket.fair);
      
      let priceMessage = '';
      let priceQuickReplies = [];
      
      if (hasMarketDepth) {
        const marketInfo = [];
        if (spec.currentMarket.bid) marketInfo.push(`Best Bid: $${spec.currentMarket.bid}/MT`);
        if (spec.currentMarket.ask) marketInfo.push(`Best Ask: $${spec.currentMarket.ask}/MT`);
        if (spec.currentMarket.fair) marketInfo.push(`Fair Value: $${spec.currentMarket.fair}/MT`);
        
        priceMessage = `Current market:\n• ${marketInfo.join('\n• ')}\n\n`;
        
        if (spec.currentMarket.fair) {
          priceQuickReplies.push({ label: `$${spec.currentMarket.fair} (Fair Value)`, value: spec.currentMarket.fair.toString() });
        }
        if (spec.currentMarket.bid) {
          priceQuickReplies.push({ label: `$${spec.currentMarket.bid}`, value: spec.currentMarket.bid.toString() });
        }
        if (spec.currentMarket.ask) {
          priceQuickReplies.push({ label: `$${spec.currentMarket.ask}`, value: spec.currentMarket.ask.toString() });
        }
      } else {
        priceMessage = `Market depth is currently unavailable for this specification.\n\n`;
      }
      
      addBotMessage(
        `${quantity} MT ✓

${priceMessage}What's your ${tradeDetails.action === 'buy' ? 'bid' : 'offer'} price? (${spec.priceUnit})`,
        priceQuickReplies.length > 0 ? priceQuickReplies : []
      );
      setConversationState(STATES.COLLECT_PRICE);
    } else {
      const quantityOptions = [
        { label: '25 MT', value: '25' },
        { label: '50 MT', value: '50' },
        { label: '75 MT', value: '75' },
        { label: '100 MT', value: '100' }
      ];
      addBotMessage(
        `Please enter quantity in metric tons (MT):`,
        quantityOptions
      );
    }
  };

  const handlePriceInput = (input) => {
    const spec = COMMODITY_SPECS[tradeDetails.commodity];
    const price = parseInt(input.replace(/[^0-9]/g, ''));

    if (price && price > 0) {
      const updatedDetails = { ...tradeDetails, price };
      setTradeDetails(updatedDetails);
      
      // Generate contract summary
      const totalMT = updatedDetails.quantity; // Already in MT
      const notional = totalMT * price;
      const margin = Math.round(notional * 0.2);
      const instrumentId = generateInstrumentIdFromDetails(updatedDetails, spec);
      
      const qualityString = Object.entries(updatedDetails.quality)
        .map(([k, v]) => `${v}`)
        .join(' / ');

      addBotMessage(
        `📋 CONTRACT SUMMARY

═══════════════════════════════

📦 Instrument:
${instrumentId}

🏷️ Specification:
• Commodity: ${spec.name}
• Origin: ${updatedDetails.origin}
• Crop Year: ${updatedDetails.cropYear}
• Quality: ${qualityString}
${updatedDetails.variety ? `• Variety: ${updatedDetails.variety}` : ''}

🚢 Delivery:
• Incoterm: ${updatedDetails.incoterm}
• Shipment: ${updatedDetails.shipmentWindow}

💰 Trade Details:
• Action: ${updatedDetails.action === 'buy' ? 'BUY (Bid)' : 'SELL (Offer)'}
• Quantity: ${totalMT} ${spec.lotUnit}
• Price: $${price.toLocaleString()} ${spec.priceUnit}
• Total Value: $${notional.toLocaleString()}
• Initial Margin (20%): $${margin.toLocaleString()}

═══════════════════════════════

⚠️ By confirming, Hectar becomes your counterparty.

Do you want to proceed with this ${updatedDetails.action === 'buy' ? 'bid' : 'offer'}?`,
        [
          { label: '✅ Yes, confirm', value: 'yes' },
          { label: '✏️ Modify', value: 'modify' },
          { label: '❌ Cancel', value: 'cancel' }
        ],
        true,
        {
          instrumentId,
          spec,
          details: updatedDetails,
          totalMT,
          notional,
          margin
        }
      );
      setConversationState(STATES.CONFIRM_DRAFT);
    } else {
      const hasMarketDepth = spec.currentMarket && 
                            (spec.currentMarket.bid || spec.currentMarket.ask || spec.currentMarket.fair);
      
      let priceQuickReplies = [];
      if (hasMarketDepth) {
        if (spec.currentMarket.fair) {
          priceQuickReplies.push({ label: `$${spec.currentMarket.fair} (Fair Value)`, value: spec.currentMarket.fair.toString() });
        }
        if (spec.currentMarket.bid) {
          priceQuickReplies.push({ label: `$${spec.currentMarket.bid}`, value: spec.currentMarket.bid.toString() });
        }
        if (spec.currentMarket.ask) {
          priceQuickReplies.push({ label: `$${spec.currentMarket.ask}`, value: spec.currentMarket.ask.toString() });
        }
      }
      
      addBotMessage(
        `Please enter a valid price in ${spec.priceUnit}:`,
        priceQuickReplies
      );
    }
  };

  const generateInstrumentIdFromDetails = (details, spec) => {
    const originCode = details.origin.substring(0, 3).toUpperCase();
    const qualityValues = Object.values(details.quality).slice(0, 2).join('/');
    const incoCode = details.incoterm.split(' ')[0];
    const destMatch = details.incoterm.match(/(?:CFR|FOB)\s+(\w+)/);
    const destCode = destMatch ? destMatch[1].substring(0, 3).toUpperCase() : 'DST';
    
    let shipMonth;
    if (details.shipmentWindow === 'Immediate Delivery') {
      const now = new Date();
      shipMonth = now.toLocaleString('en-US', { month: 'short' }).substring(0, 3).toUpperCase() + 
                  now.getFullYear().toString().slice(-2);
    } else {
      const parts = details.shipmentWindow.split(' ');
      shipMonth = parts[0].substring(0, 3).toUpperCase() + 
                  (parts[1] ? parts[1].slice(-2) : '');
    }
    
    return `${spec.code}-${originCode}-${qualityValues}-${incoCode}-${destCode}-${shipMonth}`;
  };

  const handleDraftConfirmation = (input) => {
    if (input.includes('yes') || input.includes('confirm') || input.includes('✅')) {
      const spec = COMMODITY_SPECS[tradeDetails.commodity];
      const totalMT = tradeDetails.quantity; // Already in MT
      const notional = totalMT * tradeDetails.price;
      const tradeId = `#${spec.code}-2026-${String(Math.floor(Math.random() * 90000) + 10000)}`;
      
      addBotMessage(
        `🎉 Order Submitted Successfully!

═══════════════════════════════

Trade ID: ${tradeId}
Status: ⏳ PENDING SIGNATURE

Your ${tradeDetails.action === 'buy' ? 'bid' : 'offer'} has been registered.

📝 A binding contract document will be generated once matched. Please confirm you authorize Hectar to act as central counterparty.

Type "SIGN" to digitally authorize this order:`,
        [
          { label: '✍️ SIGN', value: 'sign' },
          { label: '❌ Withdraw', value: 'withdraw' }
        ]
      );
      setConversationState(STATES.SIGN_CONTRACT);
    } else if (input.includes('modify') || input.includes('edit')) {
      addBotMessage(
        `No problem. What would you like to change?`,
        [
          { label: '💰 Price', value: 'price' },
          { label: '📦 Quantity', value: 'quantity' },
          { label: '🔄 Start Over', value: 'restart' }
        ]
      );
    } else if (input.includes('cancel')) {
      setTradeDetails({
        action: null,
        commodity: null,
        origin: null,
        cropYear: null,
        quality: {},
        variety: null,
        incoterm: null,
        shipmentWindow: null,
        quantity: null,
        price: null
      });
      addBotMessage(
        `Order cancelled. No worries — I'm here when you're ready.

What would you like to do?`,
        [
          { label: '📥 Buy (Bid)', value: 'buy' },
          { label: '📤 Sell (Offer)', value: 'sell' },
          { label: '📊 Check Prices', value: 'prices' }
        ]
      );
      setConversationState(STATES.SELECT_ACTION);
    }
  };

  const handleSignature = (input) => {
    if (input.includes('sign') || input.includes('✍️')) {
      const spec = COMMODITY_SPECS[tradeDetails.commodity];
      const instrumentId = generateInstrumentIdFromDetails(tradeDetails, spec);
      const tradeId = `#${spec.code}-2026-${String(Math.floor(Math.random() * 90000) + 10000)}`;
      
      addBotMessage(
        `✅ ORDER CONFIRMED & SIGNED

═══════════════════════════════

🎯 Your ${tradeDetails.action === 'buy' ? 'BID' : 'OFFER'} is now LIVE

Trade ID: ${tradeId}
Instrument: ${instrumentId}
Status: 🟢 ACTIVE

Your order is now visible on the Hectar Market Board. You'll be notified instantly when matched.

📄 Contract document: RCN-STD-V3
   Will be generated upon match

💳 Initial Margin: Required within 24h of match

Thank you for trading with Hectar! 🤝`,
        [
          { label: '📊 View Market', value: 'prices' },
          { label: '➕ New Trade', value: 'buy' }
        ]
      );
      
      // Reset for new trade
      setTradeDetails({
        action: null,
        commodity: null,
        origin: null,
        cropYear: null,
        quality: {},
        variety: null,
        incoterm: null,
        shipmentWindow: null,
        quantity: null,
        price: null
      });
      setConversationState(STATES.SELECT_ACTION);
    } else if (input.includes('withdraw')) {
      setTradeDetails({
        action: null,
        commodity: null,
        origin: null,
        cropYear: null,
        quality: {},
        variety: null,
        incoterm: null,
        shipmentWindow: null,
        quantity: null,
        price: null
      });
      addBotMessage(
        `Order withdrawn. Your order has not been placed.

Ready when you are:`,
        [
          { label: '📥 Buy (Bid)', value: 'buy' },
          { label: '📤 Sell (Offer)', value: 'sell' }
        ]
      );
      setConversationState(STATES.SELECT_ACTION);
    }
  };

  const handleSend = () => {
    if (inputValue.trim()) {
      processInput(inputValue.trim());
      setInputValue('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={{
      width: '100%',
      maxWidth: '480px',
      height: '100vh',
      maxHeight: '900px',
      margin: '0 auto',
      display: 'flex',
      flexDirection: 'column',
      background: '#0a0f1a',
      fontFamily: "'SF Pro Text', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background pattern */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.02'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        pointerEvents: 'none'
      }} />

      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #0d2818 0%, #0a1628 100%)',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: '14px',
        borderBottom: '1px solid rgba(34, 197, 94, 0.2)',
        position: 'relative',
        zIndex: 10
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          background: '#9333ea',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(147, 51, 234, 0.4)',
          overflow: 'hidden',
          position: 'relative'
        }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ filter: 'drop-shadow(0 0 2px rgba(255,255,255,0.5))' }}>
            {/* Stylized H/Butterfly symbol */}
            <path d="M8 10C8 8 10 6 12 6C14 6 16 8 16 10L16 18C16 20 14 22 12 22C10 22 8 20 8 18L8 10Z" stroke="white" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
            <path d="M20 10C20 8 18 6 16 6C14 6 12 8 12 10L12 18C12 20 14 22 16 22C18 22 20 20 20 18L20 10Z" stroke="white" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
            <line x1="14" y1="6" x2="14" y2="22" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{
            color: '#f0fdf4',
            fontSize: '17px',
            fontWeight: '600',
            letterSpacing: '-0.02em'
          }}>
            Hectar Global
          </div>
          <div style={{
            color: '#86efac',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#22c55e',
              animation: 'pulse 2s infinite'
            }} />
            Online
          </div>
        </div>
        <div style={{
          display: 'flex',
          gap: '8px'
        }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#d1d5db',
            fontSize: '18px',
            cursor: 'pointer'
          }}>
            📞
          </div>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#d1d5db',
            fontSize: '16px',
            cursor: 'pointer'
          }}>
            ⋮
          </div>
        </div>
      </div>

      {/* Messages */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        position: 'relative',
        zIndex: 1
      }}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: msg.type === 'user' ? 'flex-end' : 'flex-start',
              animation: 'fadeIn 0.3s ease-out'
            }}
          >
            <div style={{
              maxWidth: '85%',
              padding: msg.isContract ? '16px' : '12px 16px',
              borderRadius: msg.type === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
              background: msg.type === 'user' 
                ? 'linear-gradient(135deg, #166534 0%, #15803d 100%)'
                : msg.isContract 
                  ? 'linear-gradient(135deg, #1a1f35 0%, #0f172a 100%)'
                  : '#1e293b',
              color: '#f1f5f9',
              fontSize: '15px',
              lineHeight: '1.5',
              whiteSpace: 'pre-wrap',
              boxShadow: msg.isContract 
                ? '0 4px 20px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)'
                : '0 2px 8px rgba(0,0,0,0.15)',
              border: msg.isContract ? '1px solid rgba(34, 197, 94, 0.3)' : 'none'
            }}>
              {msg.text}
            </div>
            
            {/* Quick Replies */}
            {msg.quickReplies && (
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
                marginTop: '10px',
                maxWidth: '100%'
              }}>
                {msg.quickReplies.map((reply, rIdx) => (
                  <button
                    key={rIdx}
                    onClick={() => handleQuickReply(reply.value)}
                    style={{
                      padding: '10px 18px',
                      borderRadius: '24px',
                      border: '1.5px solid #22c55e',
                      background: 'rgba(34, 197, 94, 0.1)',
                      color: '#86efac',
                      fontSize: '14px',
                      fontWeight: '500',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      whiteSpace: 'nowrap'
                    }}
                    onMouseOver={(e) => {
                      e.target.style.background = 'rgba(34, 197, 94, 0.25)';
                      e.target.style.transform = 'translateY(-1px)';
                    }}
                    onMouseOut={(e) => {
                      e.target.style.background = 'rgba(34, 197, 94, 0.1)';
                      e.target.style.transform = 'translateY(0)';
                    }}
                  >
                    {reply.label}
                  </button>
                ))}
              </div>
            )}
            
            <div style={{
              fontSize: '11px',
              color: '#64748b',
              marginTop: '4px',
              paddingLeft: msg.type === 'user' ? '0' : '4px',
              paddingRight: msg.type === 'user' ? '4px' : '0'
            }}>
              {formatTime(msg.timestamp)}
              {msg.type === 'user' && ' ✓✓'}
            </div>
          </div>
        ))}
        
        {/* Typing indicator */}
        {isTyping && (
          <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            animation: 'fadeIn 0.3s ease-out'
          }}>
            <div style={{
              padding: '14px 20px',
              borderRadius: '20px 20px 20px 4px',
              background: '#1e293b',
              display: 'flex',
              gap: '5px'
            }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#64748b',
                animation: 'bounce 1.4s infinite ease-in-out both',
                animationDelay: '0s'
              }} />
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#64748b',
                animation: 'bounce 1.4s infinite ease-in-out both',
                animationDelay: '0.2s'
              }} />
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#64748b',
                animation: 'bounce 1.4s infinite ease-in-out both',
                animationDelay: '0.4s'
              }} />
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{
        padding: '12px 16px 24px',
        background: 'linear-gradient(180deg, transparent 0%, #0a0f1a 20%)',
        position: 'relative',
        zIndex: 10
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: '#1e293b',
          borderRadius: '28px',
          padding: '6px 8px 6px 20px',
          border: '1px solid rgba(255,255,255,0.1)'
        }}>
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type your message..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#f1f5f9',
              fontSize: '16px',
              padding: '10px 0'
            }}
          />
          <button
            onClick={handleSend}
            disabled={!inputValue.trim()}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              border: 'none',
              background: inputValue.trim() 
                ? 'linear-gradient(135deg, #166534 0%, #22c55e 100%)'
                : '#374151',
              color: '#fff',
              fontSize: '18px',
              cursor: inputValue.trim() ? 'pointer' : 'default',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s ease',
              boxShadow: inputValue.trim() ? '0 4px 12px rgba(34, 197, 94, 0.4)' : 'none'
            }}
          >
            ➤
          </button>
        </div>
      </div>

      {/* Animations */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};

export default HectarBot;
