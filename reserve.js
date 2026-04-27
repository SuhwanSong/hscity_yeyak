// ==UserScript==
// @name         화성시 통합예약 자동화
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  약관 동의 우선 실행 후, 달력 클릭 시 모든 예약 정보 재입력 (전체 UI 보존)
// @author       Xuhwan
// @match        https://yeyak.hscity.go.kr/stadiumDetail.do*
// @match        https://yeyak.hscity.go.kr/1053/3026/stadiumAreaConfirm.do*
// @match        https://yeyak.hscity.go.kr/stadiumApply.do*
// @grant        unsafeWindow
// @grant        GM_xmlhttpRequest
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    // [시스템 팝업 자동 승인]
    if (typeof unsafeWindow !== 'undefined') {
        unsafeWindow.confirm = function() { return true; };
        //unsafeWindow.alert = function() { return true; };
    }

    // ==========================================
    // 1. 플로팅 UI 및 데이터 관리 (기존 은행 데이터 100% 복구)
    // ==========================================
    const panelHTML = `
        <div id="hs-macro-panel" style="position: fixed; top: 20px; right: 20px; z-index: 999999; background: #f8f9fa; border: 2px solid #0056b3; border-radius: 8px; padding: 15px; width: 260px; box-shadow: 0 4px 8px rgba(0,0,0,0.2); font-family: sans-serif; font-size: 13px; color: #333;">
            <h3 style="margin: 0 0 10px 0; font-size: 15px; color: #0056b3; border-bottom: 1px solid #ccc; padding-bottom: 5px;">🎾 예약 매크로 (Xu)</h3>
            
            <label style="display: block; margin-bottom: 10px; font-weight: bold; cursor: pointer;">
                <input type="checkbox" id="m-autorun"> 🚀 자동 실행 켜기
            </label>

            <div style="margin-bottom: 5px;">주민번호 앞/뒷자리</div>
            <div style="display: flex; gap: 5px; margin-bottom: 10px;">
                <input type="text" id="m-res1" placeholder="92XXXX" style="width: 45%; padding: 4px; border: 1px solid #ccc; border-radius: 3px;">
                <input type="text" id="m-res2" placeholder="XXXXXXX" style="width: 55%; padding: 4px; border: 1px solid #ccc; border-radius: 3px;">
            </div>

            <div style="margin-bottom: 5px; font-weight: bold; color: #d9534f;">🔒 사내 LLM API URL</div>
            <input type="text" id="m-api-url" placeholder="https://api.internal.../v1/ocr" style="width: 100%; box-sizing: border-box; padding: 4px; margin-bottom: 10px; border: 1px solid #ccc; border-radius: 3px;">

            <div style="margin-bottom: 5px;">환불 계좌번호 (숫자만)</div>
            <input type="text" id="m-acc" placeholder="계좌번호" style="width: 100%; box-sizing: border-box; padding: 4px; margin-bottom: 10px; border: 1px solid #ccc; border-radius: 3px;">
            
            <div style="display: flex; gap: 5px; margin-bottom: 10px;">
                <div style="width: 55%;">
                    <div style="margin-bottom: 5px;">은행선택</div>
                    <select id="m-bank" style="width: 100%; box-sizing: border-box; padding: 4px; border: 1px solid #ccc; border-radius: 3px; font-size: 12px;">
                        <option value="">선택</option>
                        <option value="001">한국은행</option><option value="002">산업은행</option><option value="003">기업은행</option>
                        <option value="004">국민은행</option><option value="007">수협은행</option><option value="008">수출입은행</option>
                        <option value="011">농협은행</option><option value="012">지역 농축협</option><option value="020">우리은행</option>
                        <option value="023">SC 제일은행</option><option value="026">서울은행</option><option value="027">한국씨티은행</option>
                        <option value="031">IM뱅크(구 대구은행)</option><option value="032">부산은행</option><option value="034">광주은행</option>
                        <option value="035">제주은행</option><option value="037">전북은행</option><option value="039">경남은행</option>
                        <option value="045">새마을금고중앙회</option><option value="048">신협</option><option value="050">저축은행</option>
                        <option value="051">기타 외국계은행</option><option value="052">모건스탠리은행</option><option value="054">HSBC 은행</option>
                        <option value="055">도이치은행</option><option value="056">알비에스피엘씨은행</option><option value="057">제이피모간체이스은행</option>
                        <option value="058">미즈호은행</option><option value="059">엠유에프지은행</option><option value="060">BOA 은행</option>
                        <option value="061">비엔피파리은행</option><option value="062">중국공상은행</option><option value="063">중국은행</option>
                        <option value="064">산림 조합중앙회</option><option value="065">대화은행</option><option value="066">교통은행</option>
                        <option value="067">중국건설은행</option><option value="071">우체국</option><option value="076">신용보증기금</option>
                        <option value="077">기술보증기금</option><option value="081">하나은행</option><option value="088">신한은행</option>
                        <option value="089">케이뱅크</option><option value="090">카카오뱅크</option><option value="101">한국신용정보원</option>
                        <option value="102">대신저축은행</option><option value="103">에스비아이저축은행</option><option value="104">에이치케이저축은행</option>
                        <option value="105">웰컴저축은행</option><option value="209">유안타증권</option><option value="218">KB증권</option>
                        <option value="221">상상인증권</option><option value="222">한양증권</option><option value="223">리딩투자증권</option>
                        <option value="224">BNK 투자증권</option><option value="225">IBK 투자증권</option><option value="227">KTB 투자증권</option>
                        <option value="230">미래에셋증권</option><option value="238">미래에셋대우</option><option value="240">삼성증권</option>
                        <option value="243">한국투자증권</option><option value="247">NH 투자증권</option><option value="261">교보증권</option>
                        <option value="262">하이투자증권</option><option value="263">현대차증권</option><option value="264">키움증권</option>
                        <option value="265">이베스트투자증권</option><option value="266">SK 증권</option><option value="267">대신증권</option>
                        <option value="269">한화투자증권</option><option value="270">하나금융투자</option><option value="278">신한금융투자</option>
                        <option value="279">DB금융투자</option><option value="280">유진투자증권</option><option value="287">메리츠종합금융증권</option>
                        <option value="288">카카오페이증권</option><option value="290">부국증권</option><option value="291">신영증권</option>
                        <option value="292">케이프투자증권</option><option value="293">한국증권금융</option><option value="294">한국포스증권</option>
                        <option value="295">우리종합금융</option><option value="299">아주캐피탈</option><option value="92">토스뱅크</option>
                    </select>
                </div>
                <div style="width: 45%;">
                    <div style="margin-bottom: 5px;">예금주</div>
                    <input type="text" id="m-name" placeholder="이름" style="width: 100%; box-sizing: border-box; padding: 4px; border: 1px solid #ccc; border-radius: 3px;">
                </div>
            </div>

            <button id="m-save-btn" style="width: 100%; padding: 8px; background: #0056b3; color: white; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">정보 저장</button>
            <div id="m-status" style="margin-top: 8px; color: green; font-weight: bold; text-align: center; display: none;">저장 완료!</div>
        </div>
    `;

    const uiWrapper = document.createElement('div');
    uiWrapper.innerHTML = panelHTML;
    document.body.appendChild(uiWrapper);

    const $res1 = document.getElementById('m-res1');
    const $res2 = document.getElementById('m-res2');
    const $acc = document.getElementById('m-acc');
    const $bank = document.getElementById('m-bank');
    const $name = document.getElementById('m-name');
    const $apiUrl = document.getElementById('m-api-url');
    const $autoRun = document.getElementById('m-autorun');
    const $saveBtn = document.getElementById('m-save-btn');
    const $status = document.getElementById('m-status');

    $res1.value = localStorage.getItem('HS_RES1') || '';
    $res2.value = localStorage.getItem('HS_RES2') || '';
    $acc.value = localStorage.getItem('HS_ACC') || '';
    $bank.value = localStorage.getItem('HS_BANK') || '';
    $name.value = localStorage.getItem('HS_NAME') || '';
    $apiUrl.value = localStorage.getItem('HS_API_URL') || '';
    $autoRun.checked = localStorage.getItem('HS_AUTORUN') === 'true';

    $saveBtn.addEventListener('click', () => {
        localStorage.setItem('HS_RES1', $res1.value);
        localStorage.setItem('HS_RES2', $res2.value);
        localStorage.setItem('HS_ACC', $acc.value);
        localStorage.setItem('HS_BANK', $bank.value);
        localStorage.setItem('HS_NAME', $name.value);
        localStorage.setItem('HS_API_URL', $apiUrl.value);
        localStorage.setItem('HS_AUTORUN', $autoRun.checked);
        $status.style.display = 'block';
        setTimeout(() => { $status.style.display = 'none'; }, 2000);
    });

    const setNativeValue = (el, val) => {
        if (!el) return;
        el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        if (typeof unsafeWindow !== 'undefined' && unsafeWindow.$) unsafeWindow.$(el).trigger('change');
    };

    // ==========================================
    // 2. 페이지별 로직 (stadiumApply.do 집중)
    // ==========================================
    const currentUrl = window.location.href;

    if (currentUrl.includes('stadiumApply.do')) {
        
        // [A] 핵심 함수: 예약 폼을 전체적으로 채우는 기능
        const fillReservationForm = () => {
            console.log("매크로: 폼 데이터 자동 입력 시작...");
            
            // 1. 사용용도 및 행사내용
            const purposeCheck = document.getElementById('usePurposeCdgn');
            if (purposeCheck) purposeCheck.checked = true;
            setNativeValue(document.getElementById('usePurpose'), "테니스"); // 용도
            setNativeValue(document.getElementById('eventContent'), "개인 운동 및 친목"); // 행사내용 (필요시 수정)

            // 2. 인원
            setNativeValue(document.getElementById('personNum'), "4");

            // 3. 계좌 정보 (로컬스토리지 값 사용)
            setNativeValue(document.getElementById('refundAccount'), localStorage.getItem('HS_ACC'));
            setNativeValue(document.getElementById('refundBankCd'), localStorage.getItem('HS_BANK'));
            setNativeValue(document.getElementById('depositor'), localStorage.getItem('HS_NAME'));

            // 4. 개인정보 동의 (Privacy Check)
            const privacyAgree = document.getElementById('privacyAgree');
            if (privacyAgree && !privacyAgree.checked) {
                privacyAgree.click();
                privacyAgree.checked = true;
            }

            const depositorSearchBtn = document.getElementById('depositorSearchBtn');
            if (depositorSearchBtn) depositorSearchBtn.click();
            
        };

        // [B] 초기 실행: 약관 동의 단계 처리
        const handleInitialAgreement = () => {
            const agreeCheck = document.getElementById('agreeCheck');
            const argeeButton = document.getElementById('argeeButton'); // 사이트 오타대로 argeeButton 사용

            if (agreeCheck && !agreeCheck.checked) {
                console.log("매크로: 약관 동의 체크 중...");
                agreeCheck.click();
                agreeCheck.checked = true;
            }

            // 약관 동의 후 '확인' 버튼 클릭하여 예약 폼 호출
            if (argeeButton) {
                console.log("매크로: 약관 확인 버튼 클릭");
                argeeButton.click();
            }
        };

        const activeBtns = document.querySelectorAll('.sub-step-btn.active');
        if (activeBtns.length == 2) {
            activeBtns[1].click();           
        }

        // 페이지 로드 시 약관 동의 먼저 처리
        setTimeout(handleInitialAgreement, 500);

        // [C] 달력 클릭 이벤트 감시
        document.addEventListener('click', (e) => {
            // 클릭된 요소가 달력(divCalendar) 내부의 날짜 관련 요소인지 확인
            if (e.target.closest('#divCalendar')) {
                console.log("매크로: 달력 클릭 감지. 폼 재입력 예약...");
                
                // 달력 클릭 후 사이트 자체 스크립트가 실행될 시간을 벌어줌 (0.5초 대기 후 입력)
                setTimeout(() => {
                    fillReservationForm();
                }, 500);
            }
        });

        // [D] 자동 실행(Full Auto) 시퀀스
        if ($autoRun.checked) {
            const depSearchBtn = document.getElementById('depositorSearchBtn');
            if (depSearchBtn) {
                setTimeout(() => depSearchBtn.click(), 2000);
            }
        }

        const addConfirmButton = () => {
            if (document.getElementById('hs-confirm-btn')) return;
            const costSumText = document.getElementById('costSumText');
            if (!costSumText) return;

            const btn = document.createElement('button');
            btn.id = 'hs-confirm-btn';
            btn.textContent = '✅ 확인 후 예약';
            btn.style.cssText = 'margin-left:8px; padding:4px 10px; background:#28a745; color:white; border:none; border-radius:4px; font-weight:bold; cursor:pointer;';

            btn.addEventListener('click', () => {
                costSumText.click();   
                setTimeout(() => {
                    const applyBtn = document.getElementById('applyBtn');
                    if (applyBtn) applyBtn.click();
                }, 600);
            });

            costSumText.insertAdjacentElement('afterend', btn);
        };
    }

    // stadiumAreaConfirm.do 등 다른 페이지 로직
    if (currentUrl.includes('stadiumAreaConfirm.do')) {
        const res1Input = document.getElementById('resident1');
        const res2Input = document.getElementById('resident2');
        const privAgree = document.getElementById('privacyAgree');
        if ($res1.value) setNativeValue(res1Input, $res1.value);
        if ($res2.value) setNativeValue(res2Input, $res2.value);
        if (privAgree && !privAgree.checked) { privAgree.click(); privAgree.checked = true; }
        const applyBtn = document.getElementById('applyBtn');
        if (applyBtn) applyBtn.click();
    }
})();
