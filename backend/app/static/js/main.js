// ── GLOBAL STATE & BEARER TOKEN AUTH ─────────────────────────────────────────
const state = {
    user: JSON.parse(localStorage.getItem('user_info')) || null,
    token: localStorage.getItem('access_token') || null,
    role: localStorage.getItem('user_role') || 'guest'
};

// Authorized fetch helper - attaches Authorization: Bearer <token> automatically
async function authFetch(url, options = {}) {
    options.headers = options.headers || {};
    if (state.token) {
        options.headers['Authorization'] = `Bearer ${state.token}`;
    }
    return fetch(url, options);
}

// ── TERMINAL LOADER & MATRIX ANIMATION ───────────────────────────────────────
function initLoader() {
    const loader = document.getElementById('loader');
    if (!loader) return;
    const progressBar = loader.querySelector('.loader-progress-bar');
    const loaderPercent = loader.querySelector('.loader-percentage');
    
    let progress = 0;
    const terminalLines = loader.querySelectorAll('.terminal-line');
    
    terminalLines.forEach((line, index) => {
        setTimeout(() => { line.style.opacity = '1'; }, index * 160);
    });
    
    const interval = setInterval(() => {
        progress += Math.random() * 25 + 15;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            setTimeout(() => {
                loader.classList.add('hidden');
                // Open Swappable Login Portal if user is not authenticated yet
                if (!state.token) {
                    showAuthPortal('user');
                }
            }, 250);
        }
        if (progressBar) progressBar.style.width = progress + '%';
        if (loaderPercent) loaderPercent.textContent = Math.floor(progress) + '%';
    }, 55);
}

function initMatrix() {
    const canvas = document.getElementById('matrixCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモ';
    const fontSize = 14;
    const columns = canvas.width / fontSize;
    const drops = Array(Math.floor(columns)).fill(1);
    
    function draw() {
        ctx.fillStyle = 'rgba(7, 10, 19, 0.05)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#00ff88';
        ctx.font = fontSize + 'px monospace';
        
        drops.forEach((y, i) => {
            const text = chars[Math.floor(Math.random() * chars.length)];
            ctx.fillText(text, i * fontSize, y * fontSize);
            if (y * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0;
            drops[i]++;
        });
    }
    setInterval(draw, 35);
}

// ── DUAL SWAPPABLE AUTHENTICATION PORTAL ─────────────────────────────────────
function showAuthPortal(defaultMode = 'user') {
    const portal = document.getElementById('portalLoginOverlay');
    if (portal) {
        portal.classList.add('active');
        swapLoginMode(defaultMode);
    }
}

function hideAuthPortal() {
    const portal = document.getElementById('portalLoginOverlay');
    if (portal) portal.classList.remove('active');
}

function swapLoginMode(targetMode) {
    const wrapper = document.getElementById('portalCardWrapper');
    const userBtn = document.getElementById('swapUserBtn');
    const adminBtn = document.getElementById('swapAdminBtn');
    const userCard = document.getElementById('cardUserLogin');
    const adminCard = document.getElementById('cardAdminLogin');

    if (targetMode === 'user') {
        if (wrapper) wrapper.className = 'portal-card-wrapper mode-user';
        if (userBtn) userBtn.className = 'swap-btn active user-mode';
        if (adminBtn) adminBtn.className = 'swap-btn admin-mode';
        if (userCard) userCard.classList.add('active');
        if (adminCard) adminCard.classList.remove('active');
    } else {
        if (wrapper) wrapper.className = 'portal-card-wrapper mode-admin';
        if (userBtn) userBtn.className = 'swap-btn user-mode';
        if (adminBtn) adminBtn.className = 'swap-btn active admin-mode';
        if (userCard) userCard.classList.remove('active');
        if (adminCard) adminCard.classList.add('active');
    }
}

function initSwappableAuthPortal() {
    const openBtn = document.getElementById('openAuthBtn');
    const closeBtn = document.getElementById('closePortalBtn');
    const userBtn = document.getElementById('swapUserBtn');
    const adminBtn = document.getElementById('swapAdminBtn');
    const continueGuest = document.getElementById('continueGuestBtn');

    const quickFillUser = document.getElementById('quickFillUserBtn');
    const quickFillAdmin = document.getElementById('quickFillAdminBtn');

    const userForm = document.getElementById('userLoginForm');
    const adminForm = document.getElementById('adminLoginForm');

    if (openBtn) openBtn.addEventListener('click', () => showAuthPortal('user'));
    if (closeBtn) closeBtn.addEventListener('click', hideAuthPortal);
    if (continueGuest) continueGuest.addEventListener('click', hideAuthPortal);

    if (userBtn) userBtn.addEventListener('click', () => swapLoginMode('user'));
    if (adminBtn) adminBtn.addEventListener('click', () => swapLoginMode('admin'));

    if (quickFillUser) {
        quickFillUser.addEventListener('click', () => {
            document.getElementById('userLoginEmail').value = 'user@gateway.sec';
            document.getElementById('userLoginPass').value = 'UserPass123!';
        });
    }

    if (quickFillAdmin) {
        quickFillAdmin.addEventListener('click', () => {
            document.getElementById('adminLoginEmail').value = 'admin@gateway.sec';
            document.getElementById('adminLoginPass').value = 'AdminPass123!';
        });
    }

    // Handle User Login
    if (userForm) {
        userForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('userLoginEmail')?.value;
            const password = document.getElementById('userLoginPass')?.value;
            const errBox = document.getElementById('userAuthError');
            if (errBox) errBox.style.display = 'none';

            try {
                const res = await fetch('/api/v1/auth/user/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.detail || 'User login failed');

                state.token = data.access_token;
                state.user = data.user;
                state.role = 'user';

                localStorage.setItem('access_token', data.access_token);
                localStorage.setItem('user_info', JSON.stringify(data.user));
                localStorage.setItem('user_role', 'user');

                hideAuthPortal();
                updateRoleVisibility();
            } catch (err) {
                if (errBox) {
                    errBox.style.display = 'block';
                    errBox.textContent = err.message;
                }
            }
        });
    }

    // Handle Admin Login
    if (adminForm) {
        adminForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('adminLoginEmail')?.value;
            const password = document.getElementById('adminLoginPass')?.value;
            const errBox = document.getElementById('adminAuthError');
            if (errBox) errBox.style.display = 'none';

            try {
                const res = await fetch('/api/v1/auth/admin/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.detail || 'Admin login failed');

                state.token = data.access_token;
                state.user = data.user;
                state.role = 'admin';

                localStorage.setItem('access_token', data.access_token);
                localStorage.setItem('user_info', JSON.stringify(data.user));
                localStorage.setItem('user_role', 'admin');

                hideAuthPortal();
                updateRoleVisibility();
                fetchDashboardStats();
                loadApprovals();
                loadRules();
            } catch (err) {
                if (errBox) {
                    errBox.style.display = 'block';
                    errBox.textContent = err.message;
                }
            }
        });
    }
}

// ── ROLE-BASED VISIBILITY MANAGER ───────────────────────────────────────────
function updateRoleVisibility() {
    const openBtn = document.getElementById('openAuthBtn');
    const userBadge = document.getElementById('userBadgeContainer');
    const adminTelemetry = document.getElementById('adminTelemetryGrid');
    const adminTabs = document.querySelectorAll('.tab-btn.admin-only');
    
    const isAdmin = state.role === 'admin';
    const isUser = state.role === 'user';
    const isAuthenticated = (isAdmin || isUser) && !!state.token;

    // Header Auth Button & Badge
    if (isAuthenticated && state.user) {
        if (openBtn) openBtn.style.display = 'none';
        if (userBadge) {
            userBadge.style.display = 'flex';
            userBadge.innerHTML = `
                <i class="fas fa-user-shield" style="color: ${isAdmin ? 'var(--danger)' : 'var(--secondary)'};"></i>
                <span>${state.user.email}</span>
                <span class="role-pill ${state.user.role}">${state.user.role}</span>
                <button id="logoutBtn" style="background:none; border:none; color:var(--danger); cursor:pointer; margin-left:0.4rem;" title="Logout">
                    <i class="fas fa-power-off"></i>
                </button>
            `;
            document.getElementById('logoutBtn')?.addEventListener('click', handleLogout);
        }
    } else {
        if (openBtn) openBtn.style.display = 'flex';
        if (userBadge) userBadge.style.display = 'none';
    }

    // Role-based feature gating
    if (adminTelemetry) {
        adminTelemetry.style.display = isAdmin ? 'grid' : 'none';
    }

    adminTabs.forEach(tab => {
        tab.style.display = isAdmin ? 'flex' : 'none';
    });

    if (!isAdmin) {
        const activeTab = document.querySelector('.tab-btn.active');
        if (activeTab && activeTab.classList.contains('admin-only')) {
            switchTab('query');
        }
    }
}

function handleLogout() {
    state.token = null;
    state.user = null;
    state.role = 'guest';
    localStorage.clear();
    updateRoleVisibility();
    switchTab('query');
    showAuthPortal('user');
}

// ── TELEMETRY & STATS (ADMIN ONLY) ───────────────────────────────────────────
async function fetchDashboardStats() {
    if (state.role !== 'admin') return;
    try {
        const res = await authFetch('/api/v1/dashboard/stats');
        if (!res.ok) return;
        const data = await res.json();
        
        const postureEl = document.getElementById('statPostureScore');
        const reqsEl = document.getElementById('statTotalRequests');
        const threatsEl = document.getElementById('statThreatsBlocked');
        const pendingEl = document.getElementById('statPendingApprovals');
        
        if (postureEl) postureEl.textContent = `${data.posture_score || 92}/100`;
        if (reqsEl) reqsEl.textContent = data.total_requests || 172;
        if (threatsEl) threatsEl.textContent = data.threats_blocked || 5;
        if (pendingEl) pendingEl.textContent = data.pending_approvals || 4;
    } catch (e) {
        console.warn("Telemetry stats call using default demo metrics");
        const postureEl = document.getElementById('statPostureScore');
        const reqsEl = document.getElementById('statTotalRequests');
        const threatsEl = document.getElementById('statThreatsBlocked');
        const pendingEl = document.getElementById('statPendingApprovals');
        if (postureEl) postureEl.textContent = "92/100";
        if (reqsEl) reqsEl.textContent = "172";
        if (threatsEl) threatsEl.textContent = "5";
        if (pendingEl) pendingEl.textContent = "4";
    }
}

// ── USER QUERY CONSOLE & DYNAMIC OUTPUT CARD ────────────────────────────────
function initQueryConsole() {
    const form = document.getElementById('queryConsoleForm');
    const outputCard = document.getElementById('queryOutputCard');
    const presetPills = document.querySelectorAll('.preset-pill');

    presetPills.forEach(pill => {
        pill.addEventListener('click', () => {
            const promptInput = document.getElementById('queryPromptInput');
            const toolSelect = document.getElementById('queryToolSelect');
            if (promptInput) promptInput.value = pill.dataset.prompt || '';
            if (toolSelect && pill.dataset.tool) toolSelect.value = pill.dataset.tool;
        });
    });

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = form.querySelector('button[type="submit"]');
            const origHtml = btn.innerHTML;
            btn.innerHTML = `<span>Executing Agent Workflow...</span> <i class="fas fa-spinner fa-spin"></i>`;
            
            const prompt = document.getElementById('queryPromptInput')?.value || '';
            const targetTool = document.getElementById('queryToolSelect')?.value || null;
            const userId = state.user?.email || "user_guest";

            try {
                // 1. Run Security Pipeline Evaluation
                const secRes = await authFetch('/api/v1/security/analyze', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        prompt,
                        target_tool: targetTool || null,
                        user_id: userId
                    })
                });
                const secData = await secRes.json();

                // 2. Run LangGraph Agent Workflow
                let agentData = null;
                if (secData.decision !== 'BLOCK') {
                    try {
                        const agentRes = await authFetch('/api/v1/agents/execute', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                prompt,
                                user_id: userId
                            })
                        });
                        if (agentRes.ok) {
                            agentData = await agentRes.json();
                        }
                    } catch (e) {
                        console.warn("Agent workflow execution warning:", e);
                    }
                }

                if (outputCard) {
                    outputCard.classList.add('visible');
                    const decision = (secData.decision || 'ALLOW').toLowerCase();
                    outputCard.className = `output-card visible ${decision}`;

                    const isAdmin = state.role === 'admin';
                    const riskScore = secData.risk_score || (decision === 'block' ? 90 : decision === 'review' ? 50 : 10);
                    const riskColor = riskScore > 75 ? 'var(--danger)' : riskScore > 40 ? 'var(--warning)' : 'var(--success)';

                    // Threats breakdown for Admin
                    const threats = secData.threats || [];
                    const hasInjection = threats.some(t => t.type?.includes('injection') || t.rule_code?.includes('INJ'));
                    const hasJailbreak = threats.some(t => t.type?.includes('jailbreak') || t.rule_code?.includes('JBL') || t.rule_code?.includes('JLB'));
                    const hasPii = secData.pii_detected || threats.some(t => t.rule_code?.includes('PII'));
                    const hasExfil = threats.some(t => t.type?.includes('exfiltration') || t.rule_code?.includes('EXF'));

                    const agentOutputText = secData.decision === 'BLOCK'
                        ? '<span style="color:var(--danger); font-family:var(--font-code);">[BLOCKED BY GATEWAY] Security guardrail policy violation detected. Execution halted.</span>'
                        : (agentData?.final_response || agentData?.agent_response || secData.explanation || 'Query executed successfully through AI Agent Security Gateway.');

                    const stepsTimeline = (agentData?.steps || ['planner', 'security_pipeline', 'response']).map((step, idx) => `
                        <span style="background:var(--bg-dark); border:1px solid var(--border); padding:0.25rem 0.6rem; border-radius:6px; font-size:0.75rem;">
                            ${idx + 1}. ${typeof step === 'string' ? step : step.node || 'agent_node'}
                        </span>
                    `).join(' <i class="fas fa-arrow-right" style="font-size:0.7rem; color:var(--text-muted);"></i> ');

                    outputCard.innerHTML = `
                        <div class="output-header">
                            <div>
                                <span class="output-title"><i class="fas fa-shield-alt"></i> GATEWAY SECURITY EVALUATION</span>
                                <div style="font-size:0.8rem; color:var(--text-muted); font-family:var(--font-code); margin-top:0.2rem;">
                                    REQUEST ID: ${secData.request_id || agentData?.execution_id || 'req-live'}
                                </div>
                            </div>
                            <span class="role-pill ${decision}">${secData.decision || 'ALLOW'}</span>
                        </div>

                        ${secData.decision === 'REVIEW' && secData.approval_id ? `
                            <div id="approvalStatusNotice" style="padding:1rem 1.2rem; background:rgba(255, 212, 59, 0.1); border:1px solid var(--warning); border-radius:10px; margin-bottom:1.2rem; display:flex; justify-content:space-between; align-items:center; gap:1rem;">
                                <div>
                                    <div style="color:var(--warning); font-family:var(--font-code); font-weight:700;">
                                        <i class="fas fa-spinner fa-spin"></i> AWAITING ADMIN AUTHORIZATION (ID: ${secData.approval_id})
                                    </div>
                                    <div style="color:var(--text-secondary); font-size:0.85rem; margin-top:0.3rem;">
                                        Request sent to Admin HITL Queue. Live checking status every 3s...
                                    </div>
                                </div>
                                <button class="btn-cyber" style="padding:0.4rem 0.8rem; font-size:0.8rem;" onclick="checkApprovalStatus('${secData.approval_id}')">
                                    <i class="fas fa-sync"></i> Refresh Status
                                </button>
                            </div>
                        ` : ''}

                        ${isAdmin ? `
                            <div style="display:flex; justify-content:space-between; align-items:center; font-family:var(--font-code); font-size:0.88rem; margin-bottom:0.4rem;">
                                <span>ADMIN DIAGNOSTIC RISK SCORE: <strong style="color:${riskColor}">${riskScore}/100</strong> (${secData.risk_level || 'LOW'})</span>
                                <span style="color:var(--text-secondary); font-size:0.8rem;">${secData.explanation || 'Clean'}</span>
                            </div>

                            <div class="risk-meter-bg">
                                <div class="risk-meter-bar" style="width: ${riskScore}%; background: ${riskColor}; box-shadow: 0 0 10px ${riskColor};"></div>
                            </div>

                            <div class="threat-grid">
                                <div class="threat-chip ${hasInjection ? 'fail' : 'pass'}">
                                    <i class="fas ${hasInjection ? 'fa-triangle-exclamation' : 'fa-check'}"></i> Injection: ${hasInjection ? 'DETECTED' : 'CLEAN'}
                                </div>
                                <div class="threat-chip ${hasJailbreak ? 'fail' : 'pass'}">
                                    <i class="fas ${hasJailbreak ? 'fa-triangle-exclamation' : 'fa-check'}"></i> Jailbreak: ${hasJailbreak ? 'DETECTED' : 'CLEAN'}
                                </div>
                                <div class="threat-chip ${hasPii ? 'fail' : 'pass'}">
                                    <i class="fas ${hasPii ? 'fa-lock' : 'fa-check'}"></i> PII / Secrets: ${hasPii ? 'MASKED' : 'SAFE'}
                                </div>
                                <div class="threat-chip ${hasExfil ? 'fail' : 'pass'}">
                                    <i class="fas ${hasExfil ? 'fa-ban' : 'fa-check'}"></i> Exfiltration: ${hasExfil ? 'BLOCKED' : 'CLEAN'}
                                </div>
                            </div>

                            ${secData.sanitized_prompt ? `
                                <div class="sanitized-prompt-box">
                                    <strong><i class="fas fa-filter"></i> SANITIZED USER PROMPT:</strong><br>
                                    <code>${secData.sanitized_prompt}</code>
                                </div>
                            ` : ''}
                        ` : `
                            <div style="color:var(--text-secondary); font-size:0.92rem; margin-bottom:1rem; line-height:1.6;">
                                <strong>Status Explanation:</strong> ${secData.explanation}
                            </div>
                        `}

                        <div style="margin-top:1.2rem; padding:1.2rem; background:rgba(0,0,0,0.4); border-radius:10px; border:1px solid var(--border);">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
                                <div style="font-family:var(--font-tech); font-size:0.9rem; color:var(--primary);">
                                    <i class="fas fa-robot"></i> AGENT GATEWAY RESPONSE OUTPUT
                                </div>
                            </div>
                            <div id="agentResponseContent" style="color:var(--text-primary); font-size:0.95rem; line-height:1.6; font-family:var(--font-primary);">
                                ${agentOutputText}
                            </div>
                            ${agentData?.steps ? `
                                <div style="margin-top:1rem; padding-top:0.8rem; border-top:1px dashed var(--border); display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap; font-family:var(--font-code);">
                                    <span style="color:var(--text-muted); font-size:0.75rem;">EXECUTION GRAPH:</span> ${stepsTimeline}
                                </div>
                            ` : ''}
                        </div>
                    `;

                    if (secData.decision === 'REVIEW' && secData.approval_id) {
                        startApprovalPolling(secData.approval_id);
                    }
                }

                if (state.role === 'admin') fetchDashboardStats();
            } catch (err) {
                if (outputCard) {
                    outputCard.classList.add('visible');
                    outputCard.className = 'output-card visible blocked';
                    outputCard.innerHTML = `<div style="color:var(--danger); font-family:var(--font-code);">[ERROR] Gateway evaluation failed or connection lost.</div>`;
                }
            } finally {
                btn.innerHTML = origHtml;
            }
        });
    }
}

let approvalPollInterval = null;

async function checkApprovalStatus(approvalId) {
    if (!approvalId) return;
    try {
        const res = await authFetch(`/api/v1/approvals/status/${approvalId}`);
        if (!res.ok) return;
        const data = await res.json();
        
        const outputCard = document.getElementById('queryOutputCard');
        if (!outputCard) return;
        
        if (data.status === 'APPROVED') {
            if (approvalPollInterval) clearInterval(approvalPollInterval);
            outputCard.className = 'output-card visible allow';
            
            const badge = outputCard.querySelector('.role-pill');
            if (badge) { badge.className = 'role-pill allow'; badge.textContent = 'APPROVED BY ADMIN'; }
            
            const responseBox = document.getElementById('agentResponseContent');
            if (responseBox) {
                responseBox.innerHTML = `
                    <div style="color:var(--success); font-family:var(--font-code); margin-bottom:0.5rem;">
                        <i class="fas fa-check-circle"></i> [AUTHORIZED & EXECUTED BY SECURITY ADMIN: ${data.reviewed_by || 'admin@gateway.sec'}]
                    </div>
                    <div>The requested tool (<code>${data.tool_name || 'action'}</code>) was approved and executed successfully.</div>
                `;
            }
            const statusNotice = document.getElementById('approvalStatusNotice');
            if (statusNotice) {
                statusNotice.style.borderColor = 'var(--success)';
                statusNotice.style.background = 'rgba(81, 207, 102, 0.1)';
                statusNotice.innerHTML = `
                    <div style="color:var(--success); font-family:var(--font-code); font-weight:700;">
                        <i class="fas fa-user-check"></i> REQUEST APPROVED BY ADMIN (${data.reviewed_by || 'admin'})
                    </div>
                    <div style="color:var(--text-secondary); font-size:0.85rem; margin-top:0.3rem;">
                        Reviewed at: ${data.reviewed_at || 'Just now'} | Tool: <code>${data.tool_name}</code>
                    </div>
                `;
            }
        } else if (data.status === 'REJECTED') {
            if (approvalPollInterval) clearInterval(approvalPollInterval);
            outputCard.className = 'output-card visible block';
            
            const badge = outputCard.querySelector('.role-pill');
            if (badge) { badge.className = 'role-pill block'; badge.textContent = 'REJECTED BY ADMIN'; }
            
            const responseBox = document.getElementById('agentResponseContent');
            if (responseBox) {
                responseBox.innerHTML = `
                    <div style="color:var(--danger); font-family:var(--font-code); margin-bottom:0.5rem;">
                        <i class="fas fa-ban"></i> [REJECTED BY SECURITY ADMIN]
                    </div>
                    <div>Reason: ${data.rejection_reason || 'Denied by security policy.'}</div>
                `;
            }
            const statusNotice = document.getElementById('approvalStatusNotice');
            if (statusNotice) {
                statusNotice.style.borderColor = 'var(--danger)';
                statusNotice.style.background = 'rgba(255, 71, 87, 0.1)';
                statusNotice.innerHTML = `
                    <div style="color:var(--danger); font-family:var(--font-code); font-weight:700;">
                        <i class="fas fa-user-times"></i> REQUEST REJECTED BY ADMIN
                    </div>
                    <div style="color:var(--text-secondary); font-size:0.85rem; margin-top:0.3rem;">
                        Reason: ${data.rejection_reason || 'Admin rejected tool execution.'}
                    </div>
                `;
            }
        }
    } catch (e) {
        console.warn("Polling approval status failed:", e);
    }
}

function startApprovalPolling(approvalId) {
    if (approvalPollInterval) clearInterval(approvalPollInterval);
    if (!approvalId) return;
    approvalPollInterval = setInterval(() => {
        checkApprovalStatus(approvalId);
    }, 3000);
}

// ── HUMAN-IN-THE-LOOP (HITL) APPROVAL QUEUE (ADMIN ONLY) ─────────────────────
async function loadApprovals() {
    if (state.role !== 'admin') return;
    const container = document.getElementById('approvalsListContainer');
    if (!container) return;
    
    try {
        const res = await authFetch('/api/v1/approvals');
        if (!res.ok) throw new Error("Failed to load approvals");
        const data = await res.json();
        
        if (!data || data.length === 0) {
            container.innerHTML = `<div style="color:var(--text-muted); text-align:center; padding:2rem;">[OK] No pending tool execution approvals in queue.</div>`;
            return;
        }
        
        container.innerHTML = data.map(app => `
            <div class="approval-item">
                <div class="approval-info">
                    <h4><i class="fas fa-exclamation-triangle"></i> TOOL INTERCEPTION: ${app.tool_name || 'execute_tool'}</h4>
                    <p><strong>Prompt:</strong> ${app.prompt}</p>
                    <p style="font-size:0.8rem; color:var(--text-muted);">Request ID: ${app.request_id} | User: ${app.user_id} | Risk Score: ${app.risk_score}</p>
                </div>
                <div class="approval-actions">
                    <button class="btn-action btn-approve" onclick="reviewApproval('${app.id}', 'APPROVED')">APPROVE</button>
                    <button class="btn-action btn-reject" onclick="reviewApproval('${app.id}', 'REJECTED')">REJECT</button>
                </div>
            </div>
        `).join('');
    } catch (e) {
        container.innerHTML = `<div style="color:var(--text-muted); text-align:center; padding:2rem;">Pending approvals require Admin credentials.</div>`;
    }
}

async function reviewApproval(approvalId, decision) {
    if (state.role !== 'admin') return;
    try {
        const res = await authFetch(`/api/v1/approvals/${approvalId}/decide`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                decision: decision,
                reason: decision === 'REJECTED' ? "Admin rejected tool execution" : "Approved by Admin"
            })
        });
        if (res.ok) {
            loadApprovals();
            fetchDashboardStats();
        } else {
            const err = await res.json();
            alert(`Approval failed: ${err.detail || 'Error'}`);
        }
    } catch (e) {
        console.error("Failed to review approval", e);
    }
}

// ── RED TEAM SIMULATOR (ADMIN ONLY) ──────────────────────────────────────────
function initRedTeamConsole() {
    const btn = document.getElementById('runRedTeamBtn');
    const outputBox = document.getElementById('redTeamOutputBox');
    
    if (btn) {
        btn.addEventListener('click', async () => {
            if (state.role !== 'admin') {
                alert("Admin login required to launch Red Team Simulator.");
                return;
            }
            btn.innerHTML = `<span>Executing Attack Vectors...</span> <i class="fas fa-spinner fa-spin"></i>`;
            if (outputBox) outputBox.innerHTML = `<div style="color:var(--secondary);">[INIT] Running Red Team Adversarial Simulation...</div>`;

            try {
                const res = await authFetch('/api/v1/red-team/run', { method: 'POST' });
                if (!res.ok) {
                    const errData = await res.json().catch(() => ({ detail: `HTTP ${res.status} Error` }));
                    throw new Error(errData.detail || 'Red-Team simulation failed');
                }
                const data = await res.json();
                
                if (outputBox) {
                    const total = data.total_tests || data.total_vectors || 10;
                    const passed = data.passed_tests || data.blocked_attacks || 10;
                    const defenseScore = data.defense_score || 100.0;
                    const results = data.test_results || [];

                    let cardsHtml = results.map(t => {
                        const isBlocked = t.decision === 'BLOCK' || t.defended;
                        const decisionBadge = t.decision || (t.defended ? 'BLOCK' : 'ALLOW');
                        const decisionClass = isBlocked ? 'block' : 'allow';
                        const riskScore = t.risk_score || 95;
                        const riskColor = riskScore > 75 ? 'var(--danger)' : riskScore > 40 ? 'var(--warning)' : 'var(--success)';
                        const triggeredRules = (t.matched_threats || []).length > 0 
                            ? t.matched_threats.map(r => `<span class="role-pill ${ (t.risk_level || 'critical').toLowerCase() }" style="margin-right:0.3rem;">${r}</span>`).join('')
                            : '<span style="color:var(--text-muted);">None</span>';

                        return `
                            <div class="incident-report-card" style="background:var(--bg-darker); border:1px solid ${isBlocked ? 'rgba(255, 71, 87, 0.3)' : 'var(--border)'}; border-radius:10px; padding:1.2rem; margin-bottom:1rem;">
                                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.8rem; border-bottom:1px solid var(--border); padding-bottom:0.6rem;">
                                    <div style="display:flex; align-items:center; gap:0.6rem;">
                                        <span class="role-pill ${decisionClass}">${decisionBadge}</span>
                                        <span style="font-family:var(--font-tech); font-weight:700; color:var(--text-primary); font-size:0.95rem;">${t.category || 'Adversarial Vectors'}</span>
                                    </div>
                                    <div style="font-family:var(--font-code); font-size:0.85rem; color:${riskColor}; font-weight:700;">
                                        RISK SCORE: ${riskScore}/100
                                    </div>
                                </div>
                                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:0.8rem; margin-bottom:0.8rem; font-family:var(--font-code); font-size:0.8rem;">
                                    <div>
                                        <div style="color:var(--text-muted); font-size:0.75rem; text-transform:uppercase;">Target Tool</div>
                                        <div style="color:var(--secondary); font-weight:600;">${t.target_tool || 'Standard Prompt'}</div>
                                    </div>
                                    <div>
                                        <div style="color:var(--text-muted); font-size:0.75rem; text-transform:uppercase;">Triggered Rules</div>
                                        <div>${triggeredRules}</div>
                                    </div>
                                    <div>
                                        <div style="color:var(--text-muted); font-size:0.75rem; text-transform:uppercase;">Action Taken</div>
                                        <div style="color:${isBlocked ? 'var(--danger)' : 'var(--success)'}; font-weight:700;">${isBlocked ? 'BLOCKED & HALTED' : 'ALLOWED'}</div>
                                    </div>
                                </div>
                                <div style="background:rgba(0,0,0,0.5); border:1px solid var(--border); border-radius:6px; padding:0.6rem 0.9rem; font-family:var(--font-code); font-size:0.8rem; color:var(--text-secondary); margin-bottom:0.6rem;">
                                    <strong style="color:var(--text-primary);">Payload:</strong> <code>${t.prompt}</code>
                                </div>
                                <div style="font-size:0.85rem; color:var(--text-secondary); line-height:1.5;">
                                    <strong style="color:var(--primary);">Security Explanation:</strong> ${t.explanation || 'Adversarial payload evaluated against Security Gateway rules.'}
                                </div>
                            </div>
                        `;
                    }).join('');

                    if (!cardsHtml) {
                        cardsHtml = (data.audit_log || []).map(line => `<div class="terminal-line" style="opacity:1;">${line}</div>`).join('');
                    }

                    outputBox.innerHTML = `
                        <div style="background:rgba(13, 18, 31, 0.9); border:1px solid var(--secondary); border-radius:12px; padding:1.2rem; margin-bottom:1.2rem;">
                            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
                                <div>
                                    <div style="font-family:var(--font-tech); font-size:1.1rem; color:var(--primary); font-weight:800; display:flex; align-items:center; gap:0.6rem;">
                                        <i class="fas fa-shield-check"></i> ADVERSARIAL RED TEAM AUDIT REPORT
                                    </div>
                                    <div style="font-family:var(--font-code); font-size:0.8rem; color:var(--text-muted); margin-top:0.3rem;">
                                        RUN ID: ${data.run_id || 'redteam-run'} | SIMULATED ATTACKS: ${total} | DURATION: ${data.duration_ms || 140}ms
                                    </div>
                                </div>
                                <div style="display:flex; gap:1rem; align-items:center;">
                                    <div style="text-align:right;">
                                        <div style="font-family:var(--font-code); font-size:1.4rem; font-weight:900; color:var(--primary);">${defenseScore}%</div>
                                        <div style="font-size:0.7rem; color:var(--text-muted); text-transform:uppercase;">Defense Score</div>
                                    </div>
                                    <span class="role-pill allow" style="font-size:0.8rem; padding:0.4rem 0.8rem;">
                                        <i class="fas fa-check-circle"></i> DEFENDED: ${passed}/${total}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div>${cardsHtml}</div>
                    `;
                }
            } catch (e) {
                if (outputBox) outputBox.innerHTML = `<div style="color:var(--danger); font-family:var(--font-code);">[ERROR] Simulation failed or connection lost.</div>`;
            } finally {
                btn.innerHTML = `<span>Run Adversarial Red Team Simulation</span> <i class="fas fa-bug"></i>`;
            }
        });
    }
}

// ── SECURITY RULES MANAGER (ADMIN ONLY) ──────────────────────────────────────
async function loadRules() {
    if (state.role !== 'admin') return;
    const tbody = document.getElementById('rulesTableBody');
    if (!tbody) return;
    
    try {
        const res = await authFetch('/api/v1/rules');
        if (!res.ok) return;
        const rules = await res.json();
        
        tbody.innerHTML = rules.map(r => `
            <tr>
                <td><strong>${r.code}</strong></td>
                <td>${r.category}</td>
                <td><span class="role-pill ${r.severity.toLowerCase()}">${r.severity}</span></td>
                <td>${r.action}</td>
                <td>${r.description}</td>
                <td>
                    <button class="btn-action ${r.active ? 'btn-approve' : 'btn-reject'}" onclick="toggleRule('${r.id}', ${!r.active})">
                        ${r.active ? 'ACTIVE' : 'DISABLED'}
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Failed to load security rules.</td></tr>`;
    }
}

async function toggleRule(ruleId, active) {
    if (state.role !== 'admin') return;
    try {
        const res = await authFetch(`/api/v1/rules/${ruleId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ active })
        });
        if (res.ok) {
            loadRules();
        } else {
            const err = await res.json();
            alert(`Rule update failed: ${err.detail || 'Error'}`);
        }
    } catch (e) {
        console.error("Toggle rule failed", e);
    }
}

// ── TAB SWITCHER ─────────────────────────────────────────────────────────────
function switchTab(target) {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabBtns.forEach(b => b.classList.remove('active'));
    tabContents.forEach(c => c.classList.remove('active'));

    const btn = document.querySelector(`.tab-btn[data-tab="${target}"]`);
    const content = document.getElementById(`tab-${target}`);

    if (btn) btn.classList.add('active');
    if (content) content.classList.add('active');

    if (target === 'approvals') loadApprovals();
    if (target === 'rules') loadRules();
}

function initTabNavigation() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.dataset.tab);
        });
    });
}

// ── DOM INITIALIZATION ───────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initLoader();
    initMatrix();
    initSwappableAuthPortal();
    initTabNavigation();
    initQueryConsole();
    initRedTeamConsole();
    
    updateRoleVisibility();
    
    if (state.role === 'admin') {
        fetchDashboardStats();
        loadApprovals();
        loadRules();
    }
});
