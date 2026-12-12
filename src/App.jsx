import React, { useEffect, useRef, useState } from 'react';
import './index.css';
import { PersonalSpaceGateModal, PersonalSpaceView } from './PersonalSpace';

function App() {
    const projectsContainerRef = useRef(null);
    const projectsTrackRef = useRef(null);
    const [isGateOpen, setIsGateOpen] = useState(false);
    const [isVaultUnlocked, setIsVaultUnlocked] = useState(() => sessionStorage.getItem('ps_vault_unlocked') === '1');
    const [showPersonalSpace, setShowPersonalSpace] = useState(false);

    const certData = [
        { id: 1, permissions: '-rwxr-xr-x', owner: 'augustine', year: '2025', title: 'React_JS_Internship.cert', issuer: 'Zoople Technologies', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_activity-7367539866336694272-7nnV?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 2, permissions: '-rwxr-xr-x', owner: 'augustine', year: '2026', title: 'Cybersecurity_Internship_Completion.cert', issuer: 'Riss Technologies', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_risstechnologies-cybersecurity-ai-activity-7468689765232648192-nn0D?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 3, permissions: '-rwxrwxr--', owner: 'augustine', year: '2025', title: 'Directors_Honours_Award_SGPA_9.59.cert', issuer: 'Amal Jyothi College', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_achievement-honourslist-mcaintegrated-activity-7406625715728658432-AsCb?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 4, permissions: '-rwxrwxr--', owner: 'augustine', year: '2026', title: 'Directors_Honours_Award_SGPA_9.3.cert', issuer: 'Amal Jyothi College', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_honourslist-mcaintegrated-activity-7474100909933821952-sD5V?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 5, permissions: '-rwxrwxr--', owner: 'augustine', year: '2025', title: 'Directors_Honours_Award_SGPA_8.91.cert', issuer: 'Amal Jyothi College', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_directors-honours-award-activity-7295608663858139136-BvSL?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 6, permissions: '-rwxrwxr--', owner: 'augustine', year: '2025', title: 'Principals_Honours_List_S4.cert', issuer: 'Amal Jyothi College', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_im-happy-to-share-that-ive-obtained-a-new-activity-7367542487034261504-HYNK?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 7, permissions: '-rwxrwxr--', owner: 'augustine', year: '2024', title: 'Directors_Honours_List_S2.cert', issuer: 'Amal Jyothi College', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_im-happy-to-share-that-ive-obtained-a-new-activity-7259456289427148800-SYKh?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 43, permissions: '-rwxrwxr--', owner: 'augustine', year: '2026', title: 'Cloud_Computing_Elite_Silver.cert', issuer: 'NPTEL (IIT Kharagpur)', link: '/nptel-cloud-computing.jpg' },
        { id: 8, permissions: '-rw-r--r--', owner: 'augustine', year: '2026', title: 'Oracle_Cloud_Deployment_Bootcamp.cert', issuer: 'Oracle', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_oracle-activity-7441119032763731968-1L8s?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 9, permissions: '-rw-r--r--', owner: 'augustine', year: '2025', title: 'Google_Cloud_Foundations_Networking.cert', issuer: 'Google Cloud', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_google-cloud-computing-foundations-networking-activity-7344715210479333376-w3Hr?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 10, permissions: '-rw-r--r--', owner: 'augustine', year: '2025', title: 'Google_Cloud_Foundations_Infrastructure.cert', issuer: 'Google Cloud', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_google-cloud-computing-foundations-infrastructure-activity-7344606906516168704-IXQ-?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 11, permissions: '-rw-r--r--', owner: 'augustine', year: '2025', title: 'Google_Cloud_Foundations_Fundamentals.cert', issuer: 'Google Cloud', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_google-cloud-computing-foundations-cloud-activity-7336038370013233154-S42Q?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 12, permissions: '-rw-r--r--', owner: 'augustine', year: '2025', title: 'Database_Design.cert', issuer: 'Oracle Academy', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_proud-to-have-completed-database-foundation-activity-7403082337736998912-mCTn?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 13, permissions: '-rw-r--r--', owner: 'augustine', year: '2025', title: 'Database_Foundation.cert', issuer: 'Oracle Academy', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_proud-to-have-completed-database-foundation-activity-7403082337736998912-mCTn?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 14, permissions: '-rw-r--r--', owner: 'augustine', year: '2026', title: 'Welcome_to_ServiceNow.cert', issuer: 'ServiceNow', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_servicenow-activity-7491016817927155713-3gP5?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 15, permissions: '-rwxr-xr-x', owner: 'augustine', year: '2024', title: 'NASA_Space_Apps_Galactic_Problem_Solver.cert', issuer: 'NASA', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_nasaspaceapps-hackathon-innovation-activity-7248886345916379136-kYYy?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 16, permissions: '-r--r--r--', owner: 'augustine', year: '2025', title: 'GDG_Solution_Challenge.cert', issuer: 'Google Developer Groups', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_activity-7358051587392446464-hI_Y?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 17, permissions: '-r--r--r--', owner: 'augustine', year: '2025', title: 'Smart_India_Hackathon_2025.cert', issuer: 'MakerHub IEDC', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_activity-7383188348934201344-Fif-?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 18, permissions: '-r--r--r--', owner: 'augustine', year: '2024', title: 'Smart_India_Hackathon_2024.cert', issuer: 'MakerHub IEDC', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_sih-hackathonexperience-india-activity-7254135351869333505-Ngw9?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 44, permissions: '-r--r--r--', owner: 'augustine', year: '2026', title: 'Cyber_First_Responder.cert', issuer: 'Kerala Police', link: '/kerala-police-cyber-first-responder.jpg' },
        { id: 19, permissions: '-r--r--r--', owner: 'augustine', year: '2026', title: 'Cloud_Hacking_Webinar.cert', issuer: 'Offenso Academy', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_activity-7479423643555647488-TPNt?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 20, permissions: '-r--r--r--', owner: 'augustine', year: '2026', title: 'Inside_Modern_AI_Systems.cert', issuer: 'µLearn', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_asulearn-artificialintelligence-ai-activity-7474098596787699712-XEjW?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 21, permissions: '-rwxr-xr-x', owner: 'augustine', year: '2024', title: 'Gen_AI_Cloud_DevOps_Workshop.cert', issuer: 'ipsr solutions', link: 'https://lnkd.in/p/giQNdRgY' },
        { id: 22, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Computer_Vision_101.cert', issuer: 'Infosys Springboard', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_computer-vision-101-activity-7228960186483245056-tB_2?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 23, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Basics_of_Python.cert', issuer: 'Infosys Springboard', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_basics-of-python-activity-7242890709979004929-YKKi?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 24, permissions: '-r--r--r--', owner: 'augustine', year: '2024', title: 'IEEE_Xplore_Training.cert', issuer: 'IEEE', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_ieee-xplore-activity-7233032392897146881-BS0Y?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 25, permissions: '-r--r--r--', owner: 'augustine', year: '2024', title: 'ISRO_National_Space_Day_Quiz.cert', issuer: 'ISRO & MyGov', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_national-space-day-quiz-activity-7233031433466904577-PLaf?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 26, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Intro_to_Data_Science.cert', issuer: 'Infosys Springboard', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_introduction-to-data-science-activity-7227349275741958144-xaZh?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 27, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Intro_to_Deep_Learning.cert', issuer: 'Infosys Springboard', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_introduction-to-deep-learning-activity-7227348516589768706-FbuR?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 28, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Intro_to_RPA.cert', issuer: 'Infosys Springboard', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_introduction-to-robotic-process-automation-activity-7227348273756282881-R3bz?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 29, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Intro_to_NLP.cert', issuer: 'Infosys Springboard', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_introduction-to-natural-language-processing-activity-7227348012073656320-UX38?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 30, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Intro_to_AI.cert', issuer: 'Infosys Springboard', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_introduction-to-artificial-intelligence-activity-7227347710125711360-QXwF?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 31, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Intro_to_Responsible_AI.cert', issuer: 'Google', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_im-happy-to-share-that-ive-obtained-a-new-activity-7213878991408033792-ZAl-?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 32, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Intro_to_LLMs.cert', issuer: 'Google Developers', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_im-happy-to-share-that-ive-obtained-a-new-activity-7213878744531267584-HOCg?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 33, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Blockchain_Developer.cert', issuer: 'Simplilearn', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_blockchain-continuouslearning-simplilearncertified-activity-7198927270143479810-8jPs?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 34, permissions: '-rwxrwxr--', owner: 'augustine', year: '2024', title: 'Build_Your_Own_Generative_AI_Model.cert', issuer: 'NxtWave', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_certified-activity-7194965329381343232-Exhh?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 35, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Python_for_Beginners.cert', issuer: 'Simplilearn', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_thrilled-to-have-completed-the-python-for-activity-7180463850041810944-KdBo?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 36, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'C_Programming_Basics.cert', issuer: 'Simplilearn', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_c-activity-7178987084735508480-hZaL?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 37, permissions: '-rwxr-xr-x', owner: 'augustine', year: '2024', title: 'YIP_Voice_of_Stakeholder.cert', issuer: 'K-DISC', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_yip-activity-7174783647730814976-QxWN?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 38, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'C_for_Beginners.cert', issuer: 'Great Learning', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_c-activity-7172613845436325888-8C0c?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 39, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Digital_Logic_Circuits.cert', issuer: 'Great Learning', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_computer-architecture-digital-logic-circuits-activity-7171870797496590336-gW_y?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 40, permissions: '-rwxrwxr--', owner: 'augustine', year: '2024', title: 'AI_for_All.cert', issuer: 'Intel & Digital India', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_generativeai-ai-learning-activity-7171868971955118081-YwIj?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 41, permissions: '-rw-r--r--', owner: 'augustine', year: '2024', title: 'Intro_to_Generative_AI.cert', issuer: 'Google Cloud', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_introduction-to-generative-ai-activity-7171868145740148737-5ir4?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
        { id: 42, permissions: '-rwxrwxr--', owner: 'augustine', year: '2024', title: 'Managers_Honours_Award_SGPA_9.04.cert', issuer: 'Amal Jyothi College', link: 'https://www.linkedin.com/posts/augustine-joyal-jose_honours-certificate-activity-7169668178774597632-5cMq?utm_source=share&utm_medium=member_desktop&rcm=ACoAAEu8vOMBbs4pJZQ59RGlGZVmM9CfxzuUSvM' },
    ];

    useEffect(() => {
        const handleScroll = () => {
            if (!projectsContainerRef.current || !projectsTrackRef.current) return;

            const container = projectsContainerRef.current;
            const track = projectsTrackRef.current;

            const rect = container.getBoundingClientRect();
            const scrollableDistance = rect.height - window.innerHeight;

            let scrollProportion = -rect.top / scrollableDistance;

            if (scrollProportion < 0) scrollProportion = 0;
            if (scrollProportion > 1) scrollProportion = 1;

            const maxTranslate = track.scrollWidth - window.innerWidth;
            track.style.transform = `translateX(-${scrollProportion * maxTranslate}px)`;
        };

        window.addEventListener('scroll', handleScroll);
        // Trigger once to setup initial state
        handleScroll();

        return () => window.removeEventListener('scroll', handleScroll);
    }, [showPersonalSpace]);

    const handleOpenPersonalSpace = () => {
        if (isVaultUnlocked) {
            setShowPersonalSpace(true);
        } else {
            setIsGateOpen(true);
        }
    };

    const handleVaultAuthenticated = () => {
        sessionStorage.setItem('ps_vault_unlocked', '1');
        setIsVaultUnlocked(true);
        setIsGateOpen(false);
        setShowPersonalSpace(true);
    };

    const handleLockVault = () => {
        sessionStorage.removeItem('ps_vault_unlocked');
        setIsVaultUnlocked(false);
        setShowPersonalSpace(false);
    };

    const handleViewResume = () => {
        window.open('/resume.pdf', '_blank');
    };

    if (showPersonalSpace && isVaultUnlocked) {
        return (
            <PersonalSpaceView
                onBack={() => setShowPersonalSpace(false)}
                onLock={handleLockVault}
            />
        );
    }

    return (
        <div className="app">

            <nav className="navbar">
                <div className="logo">
                    <span className="logo-text">AUGUSTINE JOYAL JOSE</span>
                </div>
                <ul className="nav-links">
                    <li><a href="#about">About</a></li>
                    <li><a href="#skills">Skills</a></li>
                    <li><a href="#projects">Projects</a></li>
                    <li><a href="#experience">Experience</a></li>
                    <li><a href="#certifications">Certifications</a></li>
                    <li><a href="#contact">Contact</a></li>
                </ul>
                <button className="btn-primary" onClick={handleViewResume}>View Resume</button>
            </nav>

            <main className="hero" id="home">
                <div className="hero-content">
                    <div className="status-pill">
                        <span className="status-dot"></span>
                        AVAILABLE FOR WORK
                    </div>
                    <h1 className="hero-title-new">
                        Hello, I'm<br />
                        <span className="gradient-name">Augustine.</span><span className="cursor-blink">|</span>
                    </h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.2rem', color: 'var(--accent-cyan)', fontWeight: '600', fontSize: '1.05rem', flexWrap: 'wrap' }}>
                        <span>Full-Stack Developer</span>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>•</span>
                        <span>Integrated MCA Student</span>
                    </div>
                    <p className="hero-subtitle" style={{ fontSize: '1.15rem', lineHeight: '1.8', maxWidth: '550px', marginTop: '0' }}>
                        Turning ideas into functional, engaging web applications.
                    </p>
                    <button className="btn-gradient" onClick={() => document.getElementById('contact').scrollIntoView()}>GET IN TOUCH</button>
                </div>

                <div className="hero-visuals">
                    <div className="hero-profile-container">
                        {/* Animated High-tech Rings */}
                        <div className="network-ring">
                            <div className="network-node"></div>
                        </div>
                        <div className="network-ring-2"></div>
                        <div className="network-ring-3"></div>

                        {/* User Profile Picture */}
                        <img
                            src="/profile.png"
                            alt="Augustine Joyal Jose"
                            className="profile-image"
                        />
                    </div>
                </div>
            </main>

            {/* ABOUT ME SECTION (Terminal Workspace) */}
            <section id="about" className="about-terminal-section">
                <h2 className="section-title">
                    ABOUT <span className="highlight" style={{ color: 'var(--accent-cyan)' }}>ME.</span>
                </h2>

                <div className="terminal-window">
                    <div className="terminal-header">
                        <div className="terminal-dots">
                            <span className="dot red"></span>
                            <span className="dot yellow"></span>
                            <span className="dot green"></span>
                        </div>
                        <div className="terminal-title">augustine@portfolio: ~/about</div>
                    </div>
                    <div className="terminal-body" style={{ fontSize: '0.9rem' }}>
                        {/* whoami */}
                        <div className="terminal-line">
                            <span className="prompt">$&nbsp;</span>
                            <span className="command">whoami</span>
                        </div>
                        <div className="terminal-output string-output" style={{ marginBottom: '0.5rem', color: '#e2e8f0', fontWeight: 'bold' }}>
                            Augustine Joyal Jose<br />
                            <span style={{ color: 'var(--text-secondary)', fontWeight: 'normal' }}>Full-Stack Developer • Integrated MCA Student</span>
                        </div>
                        <div className="terminal-output">
                            <p>I build digital experiences that combine thoughtful UI/UX,<br />full-stack engineering, AI, and creative technology.</p>
                        </div>

                        {/* education */}
                        <div className="terminal-line mt-line">
                            <span className="prompt">$&nbsp;</span>
                            <span className="command">node education.js</span>
                        </div>
                        <div className="terminal-output string-output">
                            {`{\n  degree: "Integrated MCA",\n  status: "In Progress",\n  focus: [\n    "Algorithms & Problem Solving",\n    "Full-Stack Development",\n    "AI & Emerging Technologies"\n  ]\n}`}
                        </div>

                        {/* current focus */}
                        <div className="terminal-line mt-line">
                            <span className="prompt">$&nbsp;</span>
                            <span className="command">cat current_focus.txt</span>
                        </div>
                        <div className="terminal-output" style={{ color: 'var(--text-secondary)' }}>
                            Exploring the intersection of<br />
                            <span style={{ color: '#fff', fontWeight: 'bold' }}>Software Engineering × AI × Creative Technology</span>
                        </div>

                        {/* ping availability */}
                        <div className="terminal-line mt-line">
                            <span className="prompt">$&nbsp;</span>
                            <span className="command">ping availability</span>
                        </div>
                        <div className="terminal-output system-output">
                            Remote opportunities: <span style={{ color: '#10b981', fontWeight: 'bold' }}>ONLINE</span>
                        </div>

                        {/* socials */}
                        <div className="terminal-line mt-line">
                            <span className="prompt">$&nbsp;</span>
                            <span className="command">ls ./socials</span>
                        </div>
                        <div className="terminal-output" style={{ display: 'flex', gap: '1.5rem', color: 'var(--accent-purple)' }}>
                            <a href="#contact" style={{ color: 'inherit', textDecoration: 'none' }}>github.exe</a>
                            <a href="#contact" style={{ color: 'inherit', textDecoration: 'none' }}>linkedin.exe</a>
                        </div>

                        <div className="terminal-line mt-line">
                            <span className="prompt blink-cursor">_</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* TECH STACK (Sticky Scroll Reveal Section) */}
            <section id="skills" className="skills-sticky-section">
                <div className="sticky-sidebar">
                    <h2 className="sticky-title">
                        MY <span className="highlight" style={{ color: 'var(--accent-cyan)' }}>SKILLS</span>
                    </h2>
                    <p className="sticky-subtitle">Tools and technologies I use to build digital experiences</p>
                </div>

                <div className="scroll-panels">
                    {/* Panel 1: Frontend */}
                    <div className="scroll-panel panel-cyan">
                        <div className="panel-header">
                            <h3>FRONTEND</h3>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1.1rem' }}>Building interactive, client-facing experiences.</p>
                        <div className="panel-tags">
                            <span className="tech-pill">React.js</span>
                            <span className="tech-pill">JavaScript</span>
                            <span className="tech-pill">HTML5 & CSS3</span>
                            <span className="tech-pill">Interactive UI/UX</span>
                            <span className="tech-pill">Responsive Design</span>
                        </div>
                    </div>

                    {/* Panel 2: Backend & Database */}
                    <div className="scroll-panel panel-purple">
                        <div className="panel-header">
                            <h3>BACKEND & DATABASE</h3>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1.1rem' }}>Developing application logic and managing data.</p>
                        <div className="panel-tags">
                            <span className="tech-pill">PHP</span>
                            <span className="tech-pill">MySQL</span>
                            <span className="tech-pill">SQL</span>
                            <span className="tech-pill">XAMPP</span>
                        </div>
                    </div>

                    {/* Panel 3: Programming */}
                    <div className="scroll-panel panel-cyan">
                        <div className="panel-header">
                            <h3>PROGRAMMING</h3>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1.1rem' }}>Strengthening problem-solving through programming.</p>
                        <div className="panel-tags">
                            <span className="tech-pill">Java</span>
                            <span className="tech-pill">Python</span>
                            <span className="tech-pill">C</span>
                            <span className="tech-pill">Data Structures & Algorithms</span>
                            <span className="tech-pill">Object-Oriented Programming</span>
                        </div>
                    </div>

                    {/* Panel 4: Creative & AI */}
                    <div className="scroll-panel panel-purple">
                        <div className="panel-header">
                            <h3>CREATIVE TECH</h3>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1.1rem' }}>Pushing boundaries with immersive 3D web environments.</p>
                        <div className="panel-tags">
                            <span className="tech-pill">Three.js</span>
                            <span className="tech-pill">3D Websites</span>
                            <span className="tech-pill">Scroll Animations</span>
                            <span className="tech-pill">Motion Design</span>
                        </div>
                    </div>

                    {/* Panel 5: Tools & Technologies */}
                    <div className="scroll-panel panel-cyan">
                        <div className="panel-header">
                            <h3>TOOLS & TECHNOLOGIES</h3>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1.1rem' }}>Working with development and collaboration tools.</p>
                        <div className="panel-tags">
                            <span className="tech-pill">Git & GitHub</span>
                            <span className="tech-pill">VS Code</span>
                            <span className="tech-pill">LaTeX</span>
                            <span className="tech-pill">ServiceNow — Fundamentals</span>
                        </div>
                    </div>

                    {/* Panel 6: Security */}
                    <div className="scroll-panel panel-purple">
                        <div className="panel-header">
                            <h3>CYBERSECURITY</h3>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1.1rem' }}>Foundational understanding of security principles and network operations.</p>
                        <div className="panel-tags">
                            <span className="tech-pill">Cybersecurity Basics</span>
                            <span className="tech-pill">Python Scripting</span>
                            <span className="tech-pill">Network Fundamentals</span>
                            <span className="tech-pill">Ethical Hacking (Basic)</span>
                        </div>
                    </div>

                    {/* Panel 7: Soft Skills */}
                    <div className="scroll-panel panel-cyan">
                        <div className="panel-header">
                            <h3>SOFT SKILLS</h3>
                        </div>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1.1rem' }}>The core traits that drive successful project delivery.</p>
                        <div className="panel-tags">
                            <span className="tech-pill">Self-Learning</span>
                            <span className="tech-pill">Adaptability</span>
                            <span className="tech-pill">Attention to Detail</span>
                            <span className="tech-pill">Persistence</span>
                            <span className="tech-pill">Creativity</span>
                            <span className="tech-pill">Project Planning</span>
                            <span className="tech-pill">Troubleshooting</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* PROJECTS SECTION */}
            <section id="projects" ref={projectsContainerRef} className="projects-horizontal-section">
                <div className="projects-sticky-container">

                    <div className="projects-track" ref={projectsTrackRef}>
                        <div className="projects-intro">
                            <h2 style={{ fontSize: '3.5rem', marginBottom: '1rem', whiteSpace: 'nowrap' }}>
                                MY <span className="highlight" style={{ color: 'var(--accent-purple)' }}>PROJECTS</span>
                            </h2>
                            <p style={{ color: 'var(--text-secondary)', maxWidth: '400px', fontSize: '1.1rem', marginBottom: '0', lineHeight: '1.6' }}>
                                Handpicked applications demonstrating problem-solving, UI/UX design, and full-stack capabilities.
                            </p>
                        </div>

                        {/* Project 1: Contructa */}
                        <div className="project-card-h">
                            <div className="project-image-container cyan-glow">
                                <img src="/constructa.png" alt="Contructa UI" style={{ width: '100%', height: '100%', objectFit: 'cover', zIndex: 1, position: 'relative' }} />
                            </div>
                            <div className="project-info">
                                <h3 className="project-title">Contructa</h3>
                                <p className="project-subtitle cyan-text">Construction Management Platform</p>
                                <p className="project-desc">Architected a full-stack web platform to streamline construction management. Integrated 3D environment tracking to help stakeholders efficiently monitor progress and improve communication.</p>
                                <div className="project-tech">
                                    <span className="tech-pill">PHP & MySQL</span>
                                    <span className="tech-pill">Three.js</span>
                                    <span className="tech-pill">HTML/CSS/JS</span>
                                </div>
                            </div>
                        </div>

                        {/* Project 2: Minerva Air Conditioning */}
                        <div className="project-card-h">
                            <div className="project-image-container purple-glow">
                                <img src="/minerva.png" alt="Minerva UI" style={{ width: '100%', height: '100%', objectFit: 'cover', zIndex: 1, position: 'relative' }} />
                            </div>
                            <div className="project-info">
                                <h3 className="project-title">Minerva</h3>
                                <p className="project-subtitle purple-text">Freelance Client Website</p>
                                <p className="project-desc">Designed and developed a responsive business website for an HVAC service. Leveraged Three.js to render interactive 3D elements, creating a highly engaging and modern user experience.</p>
                                <div className="project-tech">
                                    <span className="tech-pill">HTML/CSS/JS</span>
                                    <span className="tech-pill">Three.js</span>
                                </div>
                                <div style={{ marginTop: '1.5rem', display: 'flex' }}>
                                    <a href="https://www.minervaairconditioning.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-purple)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', fontSize: '0.95rem' }}>
                                        Live Site <span style={{ fontSize: '1.2rem' }}>↗</span>
                                    </a>
                                </div>
                            </div>
                        </div>

                        {/* Project 3: Personalised Home Portal */}
                        <div className="project-card-h">
                            <div className="project-image-container cyan-glow">
                                <img src="/team.png" alt="Srishti Exhibition Team" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%', zIndex: 1, position: 'relative' }} />
                            </div>
                            <div className="project-info">
                                <h3 className="project-title">Personalised Home Portal</h3>
                                <p className="project-subtitle cyan-text">Srishti 2026 Exhibition Project</p>
                                <p className="project-desc">Led the feature expansion of Contructa alongside a 4-member team. Integrated a personalized 3D home design portal and built a fully functional Material Market featuring Razorpay payment processing.</p>
                                <div className="project-tech">
                                    <span className="tech-pill">PHP & MySQL</span>
                                    <span className="tech-pill">Three.js</span>
                                    <span className="tech-pill">Razorpay</span>
                                    <span className="tech-pill">AJAX</span>
                                    <span className="tech-pill">HTML/CSS/JS</span>
                                </div>
                            </div>
                        </div>

                        {/* Project 4: LT Gym & Fitness */}
                        <div className="project-card-h">
                            <div className="project-image-container purple-glow">
                                <img src="/lt-gym.jpg" alt="LT Gym & Fitness UI" style={{ width: '100%', height: '100%', objectFit: 'cover', zIndex: 1, position: 'relative' }} />
                            </div>
                            <div className="project-info">
                                <h3 className="project-title">LT Gym & Fitness</h3>
                                <p className="project-subtitle purple-text">Internal Gym Management System</p>
                                <p className="project-desc">Engineered an internal gym management system to streamline member onboarding, fee tracking, and daily attendance validation. Built a responsive multi-step workflow backed by PHP APIs and a MySQL database.</p>
                                <div className="project-tech">
                                    <span className="tech-pill">React.js</span>
                                    <span className="tech-pill">PHP</span>
                                    <span className="tech-pill">MySQL</span>
                                </div>
                            </div>
                        </div>

                        {/* Project 5: Traffic Signal Simulation System */}
                        <div className="project-card-h">
                            <div className="project-image-container cyan-glow">
                                <img src="/traffic-signal.jpg" alt="Traffic Signal Simulation System UI" style={{ width: '100%', height: '100%', objectFit: 'cover', zIndex: 1, position: 'relative' }} />
                            </div>
                            <div className="project-info">
                                <h3 className="project-title">Traffic Signal Simulation System</h3>
                                <p className="project-subtitle cyan-text">Java AWT Desktop Application</p>
                                <p className="project-desc">Developed a standalone desktop application simulating a three-phase traffic intersection controller. Features a vertical Red-Yellow-Green signal, digital countdown timer, and live STOP, WAIT, and GO driver directives.</p>
                                <div className="project-tech">
                                    <span className="tech-pill">Java SE</span>
                                    <span className="tech-pill">Java AWT</span>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </section>

            {/* EXPERIENCE SECTION */}
            <section id="experience" className="experience-section">
                <h2 className="section-title">
                    MY <span className="highlight" style={{ color: 'var(--accent-purple)' }}>JOURNEY.</span>
                </h2>

                <div className="timeline-container">
                    {/* Central Line */}
                    <div className="timeline-line"></div>

                    {/* Timeline Item 1 */}
                    <div className="timeline-item left">
                        <div className="timeline-dot"></div>
                        <div className="timeline-content glass-card">
                            <h3 className="timeline-date">2023 – PRESENT</h3>
                            <h4 className="timeline-role">Integrated MCA</h4>
                            <p className="timeline-org">Amal Jyothi College of Engineering</p>
                            <p className="timeline-text">Building foundations in software development, databases, data structures, web technologies, and modern computing.</p>
                        </div>
                    </div>

                    {/* Timeline Item 2 */}
                    <div className="timeline-item right">
                        <div className="timeline-dot purple-dot"></div>
                        <div className="timeline-content glass-card">
                            <h3 className="timeline-date" style={{ color: 'var(--accent-purple)' }}>2025</h3>
                            <h4 className="timeline-role">React JS Intern</h4>
                            <p className="timeline-org">Zoople Technologies</p>
                            <p className="timeline-text">Hands-on experience in frontend development and responsive user interface implementation using React.js.</p>
                        </div>
                    </div>

                    {/* Timeline Item 3 */}
                    <div className="timeline-item left">
                        <div className="timeline-dot"></div>
                        <div className="timeline-content glass-card">
                            <h3 className="timeline-date">2026</h3>
                            <h4 className="timeline-role">Cybersecurity Intern</h4>
                            <p className="timeline-org">RISS Technologies</p>
                            <p className="timeline-text">Practical exposure to cybersecurity concepts, security practices, and real-world security challenges.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* CERTIFICATIONS SECTION */}
            <section id="certifications" className="certifications-section">
                <h2 className="section-title" style={{ marginBottom: '0.5rem', textAlign: 'center' }}>
                    MY <span className="highlight" style={{ color: 'var(--accent-cyan)' }}>CERTIFICATIONS.</span>
                </h2>
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginBottom: '3rem', fontSize: '1.1rem', letterSpacing: '0.5px' }}>
                    A secure showcase of my professional certifications and academic awards.
                </p>
                <div className="terminal-window cert-terminal" style={{ maxWidth: '1400px', margin: '0 auto', width: '95%' }}>
                    <div className="terminal-header">
                        <div className="terminal-dots">
                            <span className="dot red"></span>
                            <span className="dot yellow"></span>
                            <span className="dot green"></span>
                        </div>
                        <div className="terminal-title">augustine@portfolio: ~/certifications</div>
                    </div>
                    <div className="terminal-body cert-terminal-body">
                        <div className="terminal-line" style={{ marginBottom: '1.5rem' }}>
                            <span className="prompt">$&nbsp;</span>
                            <span className="command">ls -lah | grep ".cert"</span>
                        </div>
                        <div className="terminal-output cert-output-container">
                            <table className="cert-table">
                                <thead>
                                    <tr>
                                        <th>Permissions</th>
                                        <th>User</th>
                                        <th>Year</th>
                                        <th>Issuer</th>
                                        <th>Credential</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {certData.map(cert => (
                                        <tr key={cert.id} className="cert-row">
                                            <td style={{ color: '#94a3b8' }}>{cert.permissions}</td>
                                            <td style={{ color: 'var(--accent-purple)' }}>{cert.owner}</td>
                                            <td style={{ color: '#10b981', whiteSpace: 'nowrap' }}>{cert.year}</td>
                                            <td style={{ color: 'var(--text-secondary)' }}>[{cert.issuer}]</td>
                                            <td style={{ color: 'var(--accent-cyan)', fontWeight: 'bold' }}>{cert.title}</td>
                                            <td className="cert-action-cell">
                                                {cert.link && (
                                                    <a
                                                        href={cert.link}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="hover-verify-link"
                                                        title={cert.link.includes('linkedin.com') || cert.link.includes('lnkd.in') ? 'Verify on LinkedIn' : 'View Certificate'}
                                                    >
                                                        {cert.link.includes('linkedin.com') || cert.link.includes('lnkd.in') ? 'in' : '↗'}
                                                    </a>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="terminal-line mt-line">
                            <span className="prompt">$&nbsp;</span>
                            <span className="command blink-cursor">_</span>
                        </div>
                    </div>
                </div>
            </section>

            <section id="contact" className="contact-neon-grid">
                <div className="neon-grid-overlay"></div>

                <div className="neon-grid-content">
                    <div className="grid-left">
                        <h2 className="glitch-title">
                            LET'S <span className="highlight-cyan" style={{ color: 'var(--accent-cyan)' }}>CONNECT.</span>
                        </h2>
                        <p className="grid-subtitle">
                            Ready for new opportunities, projects, and tech collaborations.<br />
                            Access the communication nodes below to initiate contact.
                        </p>

                        <div className="neon-contact-links">
                            <a href="mailto:augustinejoyaljose@gmail.com" className="neon-link">
                                <span className="link-label">EMAIL_</span>
                                <span className="link-value">augustinejoyaljose@gmail.com</span>
                            </a>
                            <a href="tel:+918075454467" className="neon-link">
                                <span className="link-label">COMM_</span>
                                <span className="link-value">+91 8075454467</span>
                            </a>
                        </div>
                    </div>

                    <div className="grid-right">
                        <div className="social-matrix">
                            <button className="matrix-btn github" onClick={() => window.open('https://github.com/Augustine-spec', '_blank')}>
                                <div className="btn-glitch-layer"></div>
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12C2 16.418 4.865 19.566 8.834 20.672C9.334 20.764 9.516 20.455 9.516 20.187C9.516 19.948 9.507 19.261 9.502 18.497C6.72 19.102 6.134 17.514 6.134 17.514C5.679 16.36 5.025 16.052 5.025 16.052C4.12 15.433 5.093 15.445 5.093 15.445C6.096 15.516 6.623 16.475 6.623 16.475C7.514 18.001 8.966 17.561 9.535 17.309C9.626 16.666 9.883 16.227 10.166 15.975C7.946 15.723 5.615 14.864 5.615 11.026C5.615 9.932 6.006 9.036 6.643 8.352C6.541 8.099 6.2 7.078 6.741 5.698C6.741 5.698 7.579 5.43 9.497 6.729C10.294 6.507 11.149 6.398 12 6.394C12.85 6.398 13.705 6.507 14.504 6.729C16.42 5.43 17.258 5.698 17.258 5.698C17.8 7.078 17.461 8.099 17.359 8.352C17.997 9.036 18.386 9.932 18.386 11.026C18.386 14.873 16.051 15.719 13.823 15.965C14.178 16.271 14.496 16.877 14.496 17.809C14.496 19.141 14.484 20.218 14.484 20.548C14.484 20.858 14.664 21.173 15.176 21.079C19.141 19.56 22 16.417 22 12C22 6.477 17.523 2 12 2Z" />
                                </svg>
                                <span>GITHUB_NODE</span>
                            </button>

                            <button className="matrix-btn linkedin" onClick={() => window.open('https://linkedin.com/in/augustine-joyal-jose', '_blank')}>
                                <div className="btn-glitch-layer"></div>
                                <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M20.447 20.452H16.9v-5.569c0-1.328-.027-3.037-1.85-3.037-1.851 0-2.134 1.445-2.134 2.939v5.667H9.37V9h3.404v1.561h.049c.474-.897 1.633-1.844 3.361-1.844 3.593 0 4.263 2.364 4.263 5.437v6.307l.006-.009zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.146 0 2.063.925 2.063 2.063 0 1.139-.917 2.065-2.063 2.065zM7.108 20.452H3.56V9h3.548v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                </svg>
                                <span>LINKEDIN_NODE</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="grid-footer">
                    <div className="cyber-line"></div>
                    <div className="footer-bottom-bar">
                        <p className="copyright">© 2026 AUGUSTINE JOYAL JOSE // SYSTEM SECURED</p>
                        <button className="personal-space-btn" onClick={handleOpenPersonalSpace}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                            <span>Personal Space</span>
                        </button>
                    </div>
                </div>
            </section>

            <PersonalSpaceGateModal
                isOpen={isGateOpen}
                onClose={() => setIsGateOpen(false)}
                onAuthenticated={handleVaultAuthenticated}
            />
        </div >
    );
}

export default App;
