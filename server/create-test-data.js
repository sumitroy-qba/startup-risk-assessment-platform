const { db } = require('./config/database');
const bcrypt = require('bcryptjs');
const ScoringEngine = require('./utils/scoring');

console.log('Creating test data for Startup Investment Risk Assessment Platform...\n');

// Test startup user data
const testUser = {
    email: 'demo@innovatetech.com',
    startup_name: 'InnovateTech Solutions',
    contact_name: 'Sarah Chen'
};

// Complete assessment answers
const testAnswers = {
    // Section A: Basic Info
    'Startup Name': 'InnovateTech Solutions',
    'Website': 'https://innovatetech.io',
    'Industry/Sector': 'SaaS',
    'Year Founded': '2022',
    'Number of Employees': '11-25',
    'Founders\' LinkedIn Profiles': 'https://linkedin.com/in/sarah-chen-ceo, https://linkedin.com/in/michael-wong-cto',

    // Section B: Offering & Product
    'Description of Offering(s)': 'InnovateTech Solutions provides an AI-powered analytics platform that helps enterprise companies transform their raw data into actionable business insights. Our platform uses advanced machine learning algorithms to identify patterns, predict trends, and recommend strategic actions. Unlike traditional analytics tools, our solution integrates seamlessly with existing data infrastructure and provides real-time insights through an intuitive dashboard. We serve mid-to-large enterprises across finance, healthcare, and retail sectors, helping them make data-driven decisions faster and more accurately. Our unique value proposition lies in our proprietary AI models that learn from each client\'s specific business context, delivering increasingly personalized and accurate insights over time.',
    'Startup Stage': 'Early Revenue',

    // Section C: Market & Geography
    'Primary Geographic Markets': ['USA', 'Canada', 'UK'],
    'Other Markets (Active/Planned)': ['EU', 'Australia'],
    'Go-to-Market Motion': 'Sales-Led',

    // Section D: Regulatory & Compliance
    'Regulatory Bodies': ['GDPR', 'ISO 27001', 'SOC 2'],
    'Compliance Readiness': 'In Progress',

    // Section E: IP
    'IP Applicable?': 'Yes',
    'IP Type': 'Patent',
    'IP Status': 'Filed',
    'IP Jurisdictions': 'USA, EU',
    'IP Reference/Link': 'https://patents.google.com/patent/US123456789',

    // Section F: Unit Economics
    'Revenue Model': 'Subscription',
    'Expected CAC (Customer Acquisition Cost)': '8000',
    'Expected LTV (Lifetime Value)': '36000',
    'Currency': 'USD',

    // Section G: Market Sizing
    'TAM (Total Addressable Market)': '50000000000',
    'SAM (Serviceable Addressable Market)': '8000000000',
    'SOM (Serviceable Obtainable Market)': '400000000',
    'Market Size Currency': 'USD',
    'Data Sources': 'Gartner Market Research Report 2024, McKinsey Digital Analytics Study, Internal market analysis based on enterprise software adoption rates',
    'Source Type': 'Analyst Report',

    // Section H: Revenue & Growth
    'Revenue Status': 'Revenue-generating',
    'Current MRR/ARR': '180000',
    'Revenue Currency': 'USD',
    'MoM Growth Rate (Last 6-12 Months)': [
        { month: 'Jan 2025', rate: 12 },
        { month: 'Feb 2025', rate: 15 },
        { month: 'Mar 2025', rate: 18 },
        { month: 'Apr 2025', rate: 14 },
        { month: 'May 2025', rate: 16 },
        { month: 'Jun 2025', rate: 17 },
        { month: 'Jul 2025', rate: 15 },
        { month: 'Aug 2025', rate: 19 },
        { month: 'Sep 2025', rate: 16 },
        { month: 'Oct 2025', rate: 18 },
        { month: 'Nov 2025', rate: 20 },
        { month: 'Dec 2025', rate: 17 }
    ],

    // Section I: Customer Contracts
    'Customer Contracts': [
        { customer: 'TechCorp Financial', value: 120000, duration: 24, terms: 'Annual renewal, 30-day termination notice, no early termination penalties' },
        { customer: 'HealthData Systems', value: 96000, duration: 12, terms: 'Monthly billing, 60-day notice, standard SLA' },
        { customer: 'RetailAnalytics Inc', value: 84000, duration: 18, terms: 'Quarterly billing, auto-renewal, performance guarantees' },
        { customer: 'Global Finance Group', value: 150000, duration: 36, terms: 'Annual contract, volume discounts, dedicated support' }
    ],
    'Top 3 Customers Revenue Share (%)': '35',

    // Section J: Expense Allocation
    'Expense Allocation': {
        tech: 35,
        marketing: 20,
        sales: 25,
        management: 10,
        operations: 10,
        other: 0
    },

    // Section K: Exit Strategy
    'Exit Type': 'Acquisition',
    'Exit Timeline': '3-5 years',
    'Target Valuation': '150000000',
    'Target Buyer Profile': 'Strategic Acquirer',

    // Section L: Self-Reported Risks
    'Top Risk #1': 'Market competition from established enterprise analytics vendors (Tableau, PowerBI, Looker) who have significantly larger market share and brand recognition. These competitors could replicate our AI features or acquire similar startups. Mitigation: Focus on superior AI accuracy, faster implementation times, and building deep customer relationships through exceptional service.',
    'Risk #1 Category': 'Market',
    'Top Risk #2': 'Technical scalability challenges as we onboard larger enterprise clients with massive data volumes. Our current infrastructure may require significant upgrades to handle Fortune 500 scale deployments. This could impact performance and customer satisfaction if not addressed proactively. Mitigation: Investing in cloud infrastructure optimization and hiring senior DevOps engineers.',
    'Risk #2 Category': 'Technology',
    'Top Risk #3': 'Evolving data privacy regulations (GDPR, CCPA, emerging AI regulations) could require substantial changes to our data processing and storage methods. New AI-specific regulations could impact our core algorithms. Compliance costs may increase significantly. Mitigation: Maintaining active legal counsel, building privacy-by-design architecture, and staying ahead of regulatory trends.',
    'Risk #3 Category': 'Regulatory'
};

// Create test user and submission
db.serialize(() => {
    // Step 1: Create startup user
    db.run(
        'INSERT INTO startup_users (email, startup_name, contact_name, status, created_by, last_login_at) VALUES (?, ?, ?, ?, ?, ?)',
        [testUser.email, testUser.startup_name, testUser.contact_name, 'Locked', 1, new Date().toISOString()],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    console.log('⚠️  Test user already exists, updating...');
                    // Get existing user
                    db.get('SELECT id FROM startup_users WHERE email = ?', [testUser.email], (err, user) => {
                        if (user) {
                            createSubmission(user.id);
                        }
                    });
                } else {
                    console.error('❌ Error creating user:', err);
                    process.exit(1);
                }
                return;
            }

            const userId = this.lastID;
            console.log(`✓ Created test user: ${testUser.startup_name} (ID: ${userId})`);
            console.log(`  Email: ${testUser.email}`);
            console.log(`  Contact: ${testUser.contact_name}\n`);

            // Step 2: Create invite code (for reference)
            const code = 'DEMO2024';
            const codeHash = bcrypt.hashSync(code, 10);
            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 7);

            db.run(
                'INSERT INTO invite_codes (startup_user_id, code_hash, expires_at, consumed_at) VALUES (?, ?, ?, ?)',
                [userId, codeHash, expiresAt.toISOString(), new Date().toISOString()],
                (err) => {
                    if (err) {
                        console.error('⚠️  Warning: Could not create invite code:', err.message);
                    } else {
                        console.log(`✓ Created invite code: ${code}\n`);
                    }
                }
            );

            // Step 3: Create submission
            createSubmission(userId);
        }
    );
});

function createSubmission(userId) {
    // Get active survey version and questions
    db.get('SELECT id FROM survey_versions WHERE is_active = 1', [], (err, version) => {
        if (err || !version) {
            console.error('❌ Error: No active survey version found');
            process.exit(1);
        }

        const versionId = version.id;

        db.all(
            'SELECT * FROM questions WHERE survey_version_id = ? ORDER BY order_index',
            [versionId],
            (err, questions) => {
                if (err) {
                    console.error('❌ Error loading questions:', err);
                    process.exit(1);
                }

                // Parse JSON fields in questions
                questions.forEach(q => {
                    if (q.options_json) q.options = JSON.parse(q.options_json);
                    if (q.scoring_rules_json) q.scoring_rules = JSON.parse(q.scoring_rules_json);
                });

                console.log(`✓ Loaded ${questions.length} questions from survey version ${versionId}\n`);

                // Calculate scores using the scoring engine
                console.log('📊 Calculating risk scores...\n');
                const scoringEngine = new ScoringEngine(testAnswers, questions);
                const scores = scoringEngine.calculateRiskScore();

                console.log('=== RISK ASSESSMENT RESULTS ===\n');
                console.log(`Overall Risk Score: ${scores.totalRiskScore.toFixed(2)}`);
                console.log(`Risk Band: ${scores.riskBand}`);
                console.log(`Decision: ${scores.decision}\n`);

                console.log('Section Scores:');
                Object.keys(scores.sectionScores).forEach(section => {
                    console.log(`  ${section}: ${scores.sectionScores[section].toFixed(2)}`);
                });

                console.log('\nKPI Scores:');
                Object.keys(scores.kpiScores).forEach(kpi => {
                    console.log(`  ${kpi}: ${scores.kpiScores[kpi].toFixed(2)}`);
                });
                console.log('\n================================\n');

                // Insert submission
                db.run(
                    `INSERT INTO survey_submissions 
           (startup_user_id, survey_version_id, answers_json, submitted_at, total_risk_score, risk_band, decision, section_risk_scores_json, kpi_scores_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        userId,
                        versionId,
                        JSON.stringify(testAnswers),
                        new Date().toISOString(),
                        scores.totalRiskScore,
                        scores.riskBand,
                        scores.decision,
                        JSON.stringify(scores.sectionScores),
                        JSON.stringify(scores.kpiScores)
                    ],
                    function (err) {
                        if (err) {
                            console.error('❌ Error creating submission:', err);
                            process.exit(1);
                        }

                        console.log(`✓ Created submission (ID: ${this.lastID})\n`);
                        console.log('✅ Test data created successfully!\n');
                        console.log('You can now:');
                        console.log('  1. View this submission in the admin panel');
                        console.log('  2. Compare it with other startups');
                        console.log('  3. Test the ranking functionality\n');
                        console.log(`Admin Panel: http://localhost:3000/admin/submissions.html\n`);

                        process.exit(0);
                    }
                );
            }
        );
    });
}
