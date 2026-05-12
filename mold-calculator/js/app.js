// 금형 제작 수량 계산기 앱

// 저장소 관리
const Storage = {
    KEYS: {
        SETTINGS: 'mold_calculator_settings',
        INPUTS: 'mold_calculator_inputs'
    },

    // 설정 저장
    saveSettings(settings) {
        localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(settings));
    },

    // 설정 불러오기
    loadSettings() {
        const data = localStorage.getItem(this.KEYS.SETTINGS);
        return data ? JSON.parse(data) : this.getDefaultSettings();
    },

    // 기본 설정
    getDefaultSettings() {
        return {
            operatingTime: '',
            cycleTime: '',
            yield: '',
            operationRate: '',
            cavity: '',
            workDays: '',
            calcUnit: 'week'
        };
    },

    // 설정 초기화
    clearSettings() {
        localStorage.removeItem(this.KEYS.SETTINGS);
    },

    // 입력값 저장
    saveInputs(inputs) {
        localStorage.setItem(this.KEYS.INPUTS, JSON.stringify(inputs));
    },

    // 입력값 불러오기
    loadInputs() {
        const data = localStorage.getItem(this.KEYS.INPUTS);
        return data ? JSON.parse(data) : {};
    },

    // 입력값 초기화
    clearInputs() {
        localStorage.removeItem(this.KEYS.INPUTS);
    }
};

// 계산 로직
const Calculator = {
    // Capa(일) 계산
    // 가동시간(초) / Cycle Time(초) * 수율(%) * 가동률(%) * Cavity(개수)
    calculateCapaDay(operatingTime, cycleTime, yieldRate, operationRate, cavity) {
        if (!operatingTime || !cycleTime || yieldRate === '' || operationRate === '' || !cavity) {
            return 0;
        }
        if (cycleTime <= 0 || cavity <= 0) {
            return 0;
        }
        const yieldDecimal = yieldRate / 100;
        const operationDecimal = operationRate / 100;
        return (operatingTime / cycleTime) * yieldDecimal * operationDecimal * cavity;
    },

    // Capa(주) 계산
    // Capa(일) * 근무일수
    calculateCapaWeek(capaDay, workDays) {
        if (!capaDay || !workDays) {
            return 0;
        }
        return capaDay * workDays;
    },

    // Capa(월) 계산
    // Capa(주) * 4
    calculateCapaMonth(capaWeek) {
        if (!capaWeek) {
            return 0;
        }
        return capaWeek * 4;
    },

    // 제작 수량 계산
    // 예상 물량 / Capa(주 or 월)
    calculateProductionQuantity(expectedQuantity, capa, calcUnit) {
        if (!expectedQuantity || !capa) {
            return 0;
        }
        if (capa <= 0) {
            return 0;
        }
        return expectedQuantity / capa;
    }
};

// 앱 메인 로직
const App = {
    elements: {},
    settings: {},
    currentInputs: {},

    // 초기화
    init() {
        this.cacheElements();
        this.loadSettings();
        this.loadInputs();
        this.bindEvents();
        this.applyDefaultValues();
        this.updateBadges();
    },

    // DOM 요소 캐싱
    cacheElements() {
        // 화면
        this.elements.mainScreen = document.getElementById('main-screen');
        this.elements.settingsScreen = document.getElementById('settings-screen');
        this.elements.pageTitle = document.getElementById('page-title');

        // 메인 화면 입력 필드
        this.elements.operatingTime = document.getElementById('operating-time');
        this.elements.cycleTime = document.getElementById('cycle-time');
        this.elements.yield = document.getElementById('yield');
        this.elements.operationRate = document.getElementById('operation-rate');
        this.elements.cavity = document.getElementById('cavity');
        this.elements.workDays = document.getElementById('work-days');
        this.elements.expectedQuantity = document.getElementById('expected-quantity');

        // 기본값 배지
        this.elements.operatingTimeBadge = document.getElementById('operating-time-badge');
        this.elements.cycleTimeBadge = document.getElementById('cycle-time-badge');
        this.elements.yieldBadge = document.getElementById('yield-badge');
        this.elements.operationRateBadge = document.getElementById('operation-rate-badge');
        this.elements.cavityBadge = document.getElementById('cavity-badge');
        this.elements.workDaysBadge = document.getElementById('work-days-badge');

        // 결과 표시
        this.elements.capaDay = document.getElementById('capa-day');
        this.elements.capaWeek = document.getElementById('capa-week');
        this.elements.capaMonth = document.getElementById('capa-month');
        this.elements.productionQuantity = document.getElementById('production-quantity');
        this.elements.productionUnit = document.getElementById('production-unit');

        // 버튼
        this.elements.calculateBtn = document.getElementById('calculate-btn');
        this.elements.resetBtn = document.getElementById('reset-btn');
        this.elements.saveSettingsBtn = document.getElementById('save-settings-btn');
        this.elements.clearSettingsBtn = document.getElementById('clear-settings-btn');

        // 설정 입력 필드
        this.elements.defaultOperatingTime = document.getElementById('default-operating-time');
        this.elements.defaultCycleTime = document.getElementById('default-cycle-time');
        this.elements.defaultYield = document.getElementById('default-yield');
        this.elements.defaultOperationRate = document.getElementById('default-operation-rate');
        this.elements.defaultCavity = document.getElementById('default-cavity');
        this.elements.defaultWorkDays = document.getElementById('default-work-days');
        this.elements.calcUnit = document.getElementById('calc-unit');

        // 네비게이션
        this.elements.navBtns = document.querySelectorAll('.nav-btn');
    },

    // 이벤트 바인딩
    bindEvents() {
        // 네비게이션
        this.elements.navBtns.forEach(btn => {
            btn.addEventListener('click', (e) => this.handleNavigation(e));
        });

        // 계산 버튼
        this.elements.calculateBtn.addEventListener('click', () => this.calculate());

        // 초기화 버튼
        this.elements.resetBtn.addEventListener('click', () => this.resetInputs());

        // 설정 저장 버튼
        this.elements.saveSettingsBtn.addEventListener('click', () => this.saveSettings());

        // 설정 초기화 버튼
        this.elements.clearSettingsBtn.addEventListener('click', () => this.clearSettings());

        // 입력 필드 변경 시 실시간 계산
        const inputFields = [
            this.elements.operatingTime,
            this.elements.cycleTime,
            this.elements.yield,
            this.elements.operationRate,
            this.elements.cavity,
            this.elements.workDays,
            this.elements.expectedQuantity
        ];

        inputFields.forEach(field => {
            field.addEventListener('input', () => {
                this.markHasValue(field);
                this.saveCurrentInputs();
            });

            field.addEventListener('change', () => {
                this.calculate();
            });
        });

        // 설정 필드 변경 시 배지 업데이트
        const settingsFields = [
            { input: this.elements.defaultOperatingTime, badge: this.elements.operatingTimeBadge },
            { input: this.elements.defaultCycleTime, badge: this.elements.cycleTimeBadge },
            { input: this.elements.defaultYield, badge: this.elements.yieldBadge },
            { input: this.elements.defaultOperationRate, badge: this.elements.operationRateBadge },
            { input: this.elements.defaultCavity, badge: this.elements.cavityBadge },
            { input: this.elements.defaultWorkDays, badge: this.elements.workDaysBadge }
        ];

        settingsFields.forEach(({ input, badge }) => {
            input.addEventListener('input', () => {
                this.updateBadge(badge, input.value);
            });
        });
    },

    // 네비게이션 처리
    handleNavigation(e) {
        const targetScreen = e.currentTarget.dataset.screen;
        
        // 네비게이션 버튼 상태 변경
        this.elements.navBtns.forEach(btn => {
            btn.classList.remove('active');
        });
        e.currentTarget.classList.add('active');

        // 화면 전환
        if (targetScreen === 'main') {
            this.elements.mainScreen.classList.add('active');
            this.elements.settingsScreen.classList.remove('active');
            this.elements.pageTitle.textContent = '금형 제작 수량 계산기';
        } else if (targetScreen === 'settings') {
            this.elements.mainScreen.classList.remove('active');
            this.elements.settingsScreen.classList.add('active');
            this.elements.pageTitle.textContent = '설정';
            this.loadSettingsToForm();
        }
    },

    // 설정 불러오기
    loadSettings() {
        this.settings = Storage.loadSettings();
    },

    // 설정을 폼에 로드
    loadSettingsToForm() {
        this.elements.defaultOperatingTime.value = this.settings.operatingTime || '';
        this.elements.defaultCycleTime.value = this.settings.cycleTime || '';
        this.elements.defaultYield.value = this.settings.yield || '';
        this.elements.defaultOperationRate.value = this.settings.operationRate || '';
        this.elements.defaultCavity.value = this.settings.cavity || '';
        this.elements.defaultWorkDays.value = this.settings.workDays || '';
        this.elements.calcUnit.value = this.settings.calcUnit || 'week';
    },

    // 기본값 적용
    applyDefaultValues() {
        const fields = [
            { input: this.elements.operatingTime, value: this.settings.operatingTime },
            { input: this.elements.cycleTime, value: this.settings.cycleTime },
            { input: this.elements.yield, value: this.settings.yield },
            { input: this.elements.operationRate, value: this.settings.operationRate },
            { input: this.elements.cavity, value: this.settings.cavity },
            { input: this.elements.workDays, value: this.settings.workDays }
        ];

        fields.forEach(({ input, value }) => {
            if (value) {
                input.value = value;
                input.setAttribute('placeholder', `기본값: ${value}`);
            }
        });
    },

    // 배지 업데이트
    updateBadges() {
        const badges = [
            { badge: this.elements.operatingTimeBadge, value: this.settings.operatingTime },
            { badge: this.elements.cycleTimeBadge, value: this.settings.cycleTime },
            { badge: this.elements.yieldBadge, value: this.settings.yield },
            { badge: this.elements.operationRateBadge, value: this.settings.operationRate },
            { badge: this.elements.cavityBadge, value: this.settings.cavity },
            { badge: this.elements.workDaysBadge, value: this.settings.workDays }
        ];

        badges.forEach(({ badge, value }) => {
            this.updateBadge(badge, value);
        });
    },

    updateBadge(badge, value) {
        if (value && value.toString().trim() !== '') {
            badge.textContent = '기본값';
            badge.classList.add('visible');
        } else {
            badge.classList.remove('visible');
        }
    },

    // 현재 입력값 저장
    saveCurrentInputs() {
        const inputs = {
            operatingTime: this.elements.operatingTime.value,
            cycleTime: this.elements.cycleTime.value,
            yield: this.elements.yield.value,
            operationRate: this.elements.operationRate.value,
            cavity: this.elements.cavity.value,
            workDays: this.elements.workDays.value,
            expectedQuantity: this.elements.expectedQuantity.value
        };
        Storage.saveInputs(inputs);
    },

    // 저장된 입력값 불러오기
    loadInputs() {
        const inputs = Storage.loadInputs();
        if (inputs) {
            if (inputs.operatingTime) this.elements.operatingTime.value = inputs.operatingTime;
            if (inputs.cycleTime) this.elements.cycleTime.value = inputs.cycleTime;
            if (inputs.yield) this.elements.yield.value = inputs.yield;
            if (inputs.operationRate) this.elements.operationRate.value = inputs.operationRate;
            if (inputs.cavity) this.elements.cavity.value = inputs.cavity;
            if (inputs.workDays) this.elements.workDays.value = inputs.workDays;
            if (inputs.expectedQuantity) this.elements.expectedQuantity.value = inputs.expectedQuantity;
        }
    },

    // 값 입력 표시
    markHasValue(element) {
        if (element.value && element.value.trim() !== '') {
            element.classList.add('has-value');
        } else {
            element.classList.remove('has-value');
        }
    },

    // 계산 실행
    calculate() {
        // 입력값 가져오기 (설정 기본값 또는 사용자 입력)
        const operatingTime = parseFloat(this.elements.operatingTime.value) || 0;
        const cycleTime = parseFloat(this.elements.cycleTime.value) || 0;
        const yieldRate = parseFloat(this.elements.yield.value) || 0;
        const operationRate = parseFloat(this.elements.operationRate.value) || 0;
        const cavity = parseFloat(this.elements.cavity.value) || 0;
        const workDays = parseFloat(this.elements.workDays.value) || 0;
        const expectedQuantity = parseFloat(this.elements.expectedQuantity.value) || 0;
        const calcUnit = this.settings.calcUnit || 'week';

        // Capa 계산
        const capaDay = Calculator.calculateCapaDay(operatingTime, cycleTime, yieldRate, operationRate, cavity);
        const capaWeek = Calculator.calculateCapaWeek(capaDay, workDays);
        const capaMonth = Calculator.calculateCapaMonth(capaWeek);

        // 제작 수량 계산
        const capaForProduction = calcUnit === 'week' ? capaWeek : capaMonth;
        const productionQuantity = Calculator.calculateProductionQuantity(expectedQuantity, capaForProduction, calcUnit);

        // 결과 표시
        this.elements.capaDay.textContent = this.formatNumber(capaDay);
        this.elements.capaWeek.textContent = this.formatNumber(capaWeek);
        this.elements.capaMonth.textContent = this.formatNumber(capaMonth);
        this.elements.productionQuantity.textContent = this.formatNumber(productionQuantity);
        this.elements.productionUnit.textContent = calcUnit === 'week' ? '주' : '월';
    },

    // 숫자 포맷팅
    formatNumber(num) {
        if (num === 0) return '0';
        if (num < 1) return num.toFixed(4);
        if (num < 10) return num.toFixed(2);
        if (num < 100) return num.toFixed(1);
        return Math.round(num).toLocaleString();
    },

    // 입력 초기화
    resetInputs() {
        this.elements.operatingTime.value = '';
        this.elements.cycleTime.value = '';
        this.elements.yield.value = '';
        this.elements.operationRate.value = '';
        this.elements.cavity.value = '';
        this.elements.workDays.value = '';
        this.elements.expectedQuantity.value = '';

        // 기본값 다시 적용
        this.applyDefaultValues();

        // 결과 초기화
        this.elements.capaDay.textContent = '0';
        this.elements.capaWeek.textContent = '0';
        this.elements.capaMonth.textContent = '0';
        this.elements.productionQuantity.textContent = '0';

        // 저장된 입력값 삭제
        Storage.clearInputs();

        // has-value 클래스 제거
        const inputs = document.querySelectorAll('.input-group input');
        inputs.forEach(input => input.classList.remove('has-value'));

        this.showToast('입력값이 초기화되었습니다.');
    },

    // 설정 저장
    saveSettings() {
        this.settings = {
            operatingTime: this.elements.defaultOperatingTime.value,
            cycleTime: this.elements.defaultCycleTime.value,
            yield: this.elements.defaultYield.value,
            operationRate: this.elements.defaultOperationRate.value,
            cavity: this.elements.defaultCavity.value,
            workDays: this.elements.defaultWorkDays.value,
            calcUnit: this.elements.calcUnit.value
        };

        Storage.saveSettings(this.settings);
        
        // 메인 화면에 기본값 적용
        this.applyDefaultValues();
        this.updateBadges();

        this.showToast('설정이 저장되었습니다.', 'success');
    },

    // 설정 초기화
    clearSettings() {
        Storage.clearSettings();
        this.settings = Storage.getDefaultSettings();
        
        // 설정 폼 초기화
        this.elements.defaultOperatingTime.value = '';
        this.elements.defaultCycleTime.value = '';
        this.elements.defaultYield.value = '';
        this.elements.defaultOperationRate.value = '';
        this.elements.defaultCavity.value = '';
        this.elements.defaultWorkDays.value = '';
        this.elements.calcUnit.value = 'week';

        // 배지 숨기기
        this.updateBadges();

        this.showToast('설정이 초기화되었습니다.');
    },

    // 토스트 메시지 표시
    showToast(message, type = '') {
        // 기존 토스트 제거
        const existingToast = document.querySelector('.toast');
        if (existingToast) {
            existingToast.remove();
        }

        // 새 토스트 생성
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);

        // 표시
        setTimeout(() => toast.classList.add('show'), 10);

        // 3초 후 숨기기
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
};

// 앱 시작
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});