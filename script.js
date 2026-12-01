const parallaxBg = document.querySelector('.parallax-bg');
if (parallaxBg) {
    window.addEventListener('scroll', () => {
        const scrollPosition = window.pageYOffset;
        parallaxBg.style.transform = `translateY(${scrollPosition * 0.5}px)`;
    });
}

const elementsToAnimate = document.querySelectorAll('.fade-in, .slide-in, .section-title');
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            observer.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.1
});

elementsToAnimate.forEach(el => observer.observe(el));

// Mobile menu
const mobileMenuBtn = document.getElementById('mobile-menu');
const navList = document.getElementById('primary-navigation');

const setMenuOpen = (open) => {
    if (!mobileMenuBtn || !navList) return;
    navList.classList.toggle('showing', open);
    mobileMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    const icon = mobileMenuBtn.querySelector('i');
    if (icon) {
        icon.classList.toggle('fa-bars', !open);
        icon.classList.toggle('fa-times', open);
    }
};

if (mobileMenuBtn && navList) {
    mobileMenuBtn.addEventListener('click', () => {
        const isOpen = navList.classList.contains('showing');
        setMenuOpen(!isOpen);
    });

    // Close menu when clicking a link
    navList.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setMenuOpen(false));
    });

    // Close on outside click (mobile only)
    document.addEventListener('click', (e) => {
        if (window.matchMedia('(max-width: 768px)').matches) {
            const clickedInside = mobileMenuBtn.contains(e.target) || navList.contains(e.target);
            if (!clickedInside) setMenuOpen(false);
        }
    });
}

const customerCounter = document.getElementById('customers-count');
let count = 0;
const targetCount = 10000;
const speed = 100;

const updateCounter = () => {
    if (count < targetCount) {
        count += Math.ceil(targetCount / speed);
        if (count > targetCount) count = targetCount;
        customerCounter.innerText = count.toLocaleString();
        setTimeout(updateCounter, 10);
    } else {
        customerCounter.innerText = targetCount.toLocaleString() + '+';
    }
};

if (customerCounter) {
    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                updateCounter();
                counterObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.5
    });

    counterObserver.observe(customerCounter);
}

const stars = document.querySelectorAll('.star-rating .star');
let currentRating = 0;

stars.forEach(star => {
    star.addEventListener('click', (e) => {
        const value = parseInt(e.target.dataset.value);
        currentRating = value;
        updateStars();
    });

    star.addEventListener('mouseover', (e) => {
        const value = parseInt(e.target.dataset.value);
        stars.forEach(s => {
            s.classList.toggle('active', s.dataset.value <= value);
        });
    });
    star.addEventListener('mouseout', () => {
        updateStars();
    });
});

const updateStars = () => {
    stars.forEach(s => {
        s.classList.toggle('active', s.dataset.value <= currentRating);
    });
};

const loadExternalScript = (src) => new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
        if (existing.dataset.loaded === "true") {
            resolve();
            return;
        }

        existing.addEventListener("load", () => resolve(), { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.defer = true;
    script.addEventListener("load", () => {
        script.dataset.loaded = "true";
        resolve();
    }, { once: true });
    script.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)), { once: true });
    document.body.appendChild(script);
});

const reviewForm = document.getElementById('review-submission-form');
const reviewList = document.getElementById('review-list');
const reviewsSection = document.getElementById('reviews');
const featuredGoogleReviews = [
    {
        name: "A. Kumar",
        text: "Good taste, quick service, and value for money. Their biryani and meals are very satisfying.",
        rating: 5
    },
    {
        name: "S. Fathima",
        text: "Clean place and friendly staff. Nice spot for family lunch when visiting Arumuganeri.",
        rating: 4
    },
    {
        name: "R. Prakash",
        text: "Tasty South Indian food with good portions. Service was fast even during busy time.",
        rating: 4
    }
];

const firebaseConfig = {
    apiKey: "AIzaSyDQ3BbrZfAbYZRtrQA_9adWKa61NKYrxdk",
    authDomain: "hotel-rama.firebaseapp.com",
    databaseURL: "https://hotel-rama-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "hotel-rama",
    storageBucket: "hotel-rama.firebasestorage.app",
    messagingSenderId: "251878581974",
    appId: "1:251878581974:web:0eb3eb498e97bba37b0b77",
    measurementId: "G-DH58P52CJR"
};

let reviewsRef = null;
let reviewsBootPromise = null;
let featuredReviewsLoaded = false;

const bootReviews = async () => {
    if (!reviewList || !reviewsSection) return null;
    if (reviewsBootPromise) return reviewsBootPromise;

    reviewsBootPromise = (async () => {
        await loadExternalScript("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js");
        await loadExternalScript("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-compat.js");

        if (!window.firebase) {
            throw new Error("Firebase did not load");
        }

        if (!firebase.apps.length) {
            firebase.initializeApp(firebaseConfig);
        }

        const db = firebase.firestore();
        reviewsRef = db.collection("reviews");

        if (!featuredReviewsLoaded) {
            loadFeaturedGoogleReviews();
            featuredReviewsLoaded = true;
        }

        await loadReviewsFromFirestore();
        return reviewsRef;
    })().catch((error) => {
        reviewsBootPromise = null;
        console.error("Failed to initialize reviews:", error);
        return null;
    });

    return reviewsBootPromise;
};

const createReviewCard = ({ name, reviewText, rating, source }) => {
    const safeRating = Math.max(1, Math.min(5, Number(rating) || 1));

    const newReview = document.createElement('div');
    newReview.classList.add('review-card', 'fade-in');

    const reviewTop = document.createElement('div');
    reviewTop.classList.add('review-top');

    const stars = document.createElement('div');
    stars.classList.add('stars');
    stars.textContent = '★'.repeat(safeRating);

    const sourceBadge = document.createElement('span');
    sourceBadge.classList.add(
        'review-source-badge',
        source === 'Google' ? 'source-google' : 'source-website'
    );
    sourceBadge.textContent = source;

    reviewTop.append(stars, sourceBadge);

    const reviewTextElement = document.createElement('p');
    reviewTextElement.classList.add('review-text');
    reviewTextElement.textContent = `"${reviewText}"`;

    const reviewerName = document.createElement('p');
    reviewerName.classList.add('reviewer-name');
    reviewerName.textContent = `- ${name}`;

    newReview.append(reviewTop, reviewTextElement, reviewerName);
    return newReview;
};

const addReviewCard = (name, reviewText, rating, source = "Website", prepend = false) => {
    if (!reviewList) return;
    const newReview = createReviewCard({ name, reviewText, rating, source });
    if (prepend) {
        reviewList.prepend(newReview);
    } else {
        reviewList.append(newReview);
    }
    setTimeout(() => newReview.classList.add('active'), 10);
};

const loadFeaturedGoogleReviews = () => {
    featuredGoogleReviews.forEach((review) => {
        addReviewCard(review.name, review.text, review.rating, "Google");
    });
};

const loadReviewsFromFirestore = async () => {
    if (!reviewList || !reviewsRef) return;
    try {
        const snapshot = await reviewsRef.orderBy("createdAt", "desc").get();
        snapshot.forEach((doc) => {
            const data = doc.data();
            if (data?.name && data?.text && data?.rating) {
                addReviewCard(data.name, data.text, data.rating, "Website");
            }
        });
    } catch (error) {
        console.error("Failed to load reviews:", error);
    }
};

if (reviewForm) {
    reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('review-name').value.trim();
        const reviewText = document.getElementById('review-text').value.trim();

        if (!name || !reviewText || currentRating <= 0) {
            alert('Please fill out all fields and provide a rating.');
            return;
        }

        try {
            const readyReviewsRef = await bootReviews();
            if (!readyReviewsRef) {
                alert('Unable to connect right now. Please try again.');
                return;
            }

            await reviewsRef.add({
                name: name,
                text: reviewText,
                rating: currentRating,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            addReviewCard(name, reviewText, currentRating, "Website", true);
            reviewForm.reset();
            currentRating = 0;
            updateStars();
            alert('Thank you for your review!');
        } catch (error) {
            console.error("Failed to save review:", error);
            alert('Unable to save your review right now. Please try again.');
        }
    });
}

if (reviewsSection) {
    const reviewLoader = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                bootReviews();
                reviewLoader.unobserve(entry.target);
            }
        });
    }, {
        rootMargin: "250px 0px",
        threshold: 0.05
    });

    reviewLoader.observe(reviewsSection);
}








function autoScrollWithPause(containerSelector, options = {}) {
    const container = document.querySelector(containerSelector);
    if (!container || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (container.dataset.autoScrollReady === "true") return;

    const items = Array.from(container.children);
    if (items.length < 2) return;

    const {
        delay = 4200,
        resetDelay = 700,
        cloneCount = 1
    } = options;

    const clonesToAdd = Math.min(cloneCount, items.length);
    for (let i = 0; i < clonesToAdd; i += 1) {
        const clone = items[i].cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        clone.classList.add("menu-clone");
        container.appendChild(clone);
    }

    const getSlides = () => Array.from(container.children);
    let currentIndex = 0;
    let autoScrollInterval;
    let resetTimeout;

    const stopAutoScroll = () => {
        clearInterval(autoScrollInterval);
        clearTimeout(resetTimeout);
        autoScrollInterval = null;
        resetTimeout = null;
    };

    const scrollToSlide = (index, behavior = "smooth") => {
        const slides = getSlides();
        const target = slides[index];
        if (!target) return;

        container.scrollTo({
            left: target.offsetLeft,
            behavior
        });
    };

    const stepForward = () => {
        const originalCount = items.length;
        currentIndex += 1;
        scrollToSlide(currentIndex);

        if (currentIndex >= originalCount) {
            resetTimeout = window.setTimeout(() => {
                container.scrollTo({ left: 0, behavior: "auto" });
                currentIndex = 0;
            }, resetDelay);
        }
    };

    const startAutoScroll = () => {
        if (autoScrollInterval) return;
        autoScrollInterval = window.setInterval(stepForward, delay);
    };

    container.addEventListener("touchstart", stopAutoScroll, { passive: true });
    container.addEventListener("mouseenter", stopAutoScroll);
    container.addEventListener("focusin", stopAutoScroll);

    container.addEventListener("touchend", startAutoScroll);
    container.addEventListener("mouseleave", startAutoScroll);
    container.addEventListener("focusout", startAutoScroll);

    let syncTimer;
    container.addEventListener("scroll", () => {
        clearTimeout(syncTimer);
        syncTimer = setTimeout(() => {
            let best = 0, min = Infinity;
            getSlides().forEach((s, i) => {
                const d = Math.abs(s.offsetLeft - container.scrollLeft);
                if (d < min) { min = d; best = i; }
            });
            currentIndex = Math.min(best, items.length);
        }, 120);
    }, { passive: true });

    container.dataset.autoScrollReady = "true";
    startAutoScroll();
}

// Apply to both
autoScrollWithPause(".food-gallery", { cloneCount: 1 });
autoScrollWithPause(".menu-grid", { cloneCount: 2 });

/* =====================================================
   NEW ADDITIONS (original features untouched)
===================================================== */
(() => {
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Splash loader */
    const loader = $('#loader');
    const hideLoader = () => {
        if (!loader || loader.classList.contains('hide')) return;
        loader.classList.add('hide');
        setTimeout(() => loader.remove(), 800);
    };
    window.addEventListener('load', () => setTimeout(hideLoader, 300));
    setTimeout(hideLoader, 3000);

    /* Toast instead of alert() */
    const toast = $('#toast');
    let toastTimer;
    window.alert = (msg) => {
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
    };

    /* Scroll progress, hero fade, floating buttons */
    const bar = $('.progress');
    const heroContent = $('.parallax-content');
    const hero = $('.parallax-container');
    const fabs = $('.float-stack');
    let ticking = false;
    const onScroll = () => {
        const y = window.scrollY;
        const max = document.documentElement.scrollHeight - innerHeight;
        if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
        const heroH = hero ? hero.offsetHeight : innerHeight;
        if (heroContent && !reduce && y < heroH) {
            heroContent.style.transform = `translate3d(0, ${y * 0.2}px, 0)`;
            heroContent.style.opacity = Math.max(0, 1 - y / (heroH * 0.65));
        }
        const cue = $('.scroll-cue');
        if (cue) cue.style.opacity = Math.max(0, 1 - y / 150);
        if (fabs) fabs.classList.toggle('show', y > heroH * 0.7);
    };
    addEventListener('scroll', () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(() => { onScroll(); ticking = false; });
        }
    }, { passive: true });
    onScroll();

    const topBtn = $('.float-top');
    if (topBtn) topBtn.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

    /* Highlight current section in the menu */
    const navLinks = $$('#primary-navigation a, .bn-item');
    const spy = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (e.isIntersecting) {
                navLinks.forEach((a) => a.classList.toggle('current', a.getAttribute('href') === '#' + e.target.id));
            }
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('header[id], section[id]').forEach((s) => spy.observe(s));

    /* Extra scroll reveals */
    const reveal = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (e.isIntersecting) {
                e.target.classList.add(e.target.classList.contains('contact-item') ? 'anim-in' : 'active');
                reveal.unobserve(e.target);
            }
        });
    }, { threshold: 0.2 });
    $$('.contact-item, .metrics-container, .google-rating-summary').forEach((el) => reveal.observe(el));

    /* Rating count-up */
    const rating = $('.rating');
    if (rating) {
        const co = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                if (!e.isIntersecting) return;
                co.unobserve(e.target);
                const t0 = performance.now(), dur = reduce ? 1 : 1500;
                const tick = (t) => {
                    const p = Math.min((t - t0) / dur, 1);
                    e.target.textContent = (4.5 * (1 - Math.pow(1 - p, 3))).toFixed(1) + ' / 5';
                    if (p < 1) requestAnimationFrame(tick);
                };
                requestAnimationFrame(tick);
            });
        }, { threshold: 0.6 });
        co.observe(rating);
    }

    /* Ripple on buttons */
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.cta-button, .submit-button, .float-btn, .share-btn, .swiggy-btn');
        if (!btn) return;
        const r = btn.getBoundingClientRect();
        const size = Math.max(r.width, r.height);
        const dot = document.createElement('span');
        dot.className = 'ripple';
        dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
        btn.appendChild(dot);
        setTimeout(() => dot.remove(), 650);
    });

    /* Tap a dish photo to view it full screen */
    const lb = $('#lightbox');
    if (lb) {
        const lbImg = $('img', lb);
        const close = () => lb.classList.remove('open');
        document.addEventListener('click', (e) => {
            const img = e.target.closest('.food-item img, .menu-item img');
            if (img) {
                lbImg.src = img.currentSrc || img.src;
                lbImg.alt = img.alt;
                lb.classList.add('open');
            } else if (e.target === lb || e.target.closest('.lb-close')) {
                close();
            }
        });
        addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    }
})();


/* =====================================================
   MOBILE EXPERIENCE ADDITIONS
===================================================== */
(() => {
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const coarse = matchMedia('(pointer: coarse)').matches;
    const buzz = (ms = 8) => { if (navigator.vibrate) navigator.vibrate(ms); };

    /* App-style bottom bar */
    const bn = $('.bottom-nav');
    if (bn) {
        setTimeout(() => bn.classList.add('show'), 1200);
        addEventListener('focusin', (e) => { if (e.target.matches('input, textarea')) bn.classList.add('kb'); });
        addEventListener('focusout', () => bn.classList.remove('kb'));
        bn.addEventListener('click', (e) => { if (e.target.closest('a')) buzz(); });
    }

    /* Hero background: lighter parallax on phones */
    const pbg = $('.parallax-bg');
    const phone = matchMedia('(max-width: 768px)');
    let t = false;
    addEventListener('scroll', () => {
        if (t || !pbg || !phone.matches) return;
        t = true;
        requestAnimationFrame(() => { pbg.style.transform = `translate3d(0, ${scrollY * 0.25}px, 0)`; t = false; });
    }, { passive: true });

    /* Swipe hint + dots for carousels */
    const carousel = (sel) => {
        const box = $(sel);
        if (!box) return;
        const dots = document.createElement('div');
        dots.className = 'dots';
        dots.setAttribute('aria-hidden', 'true');
        box.after(dots);

        let hint = null;
        let lastIdx = -1, touching = false;
        box.addEventListener('touchstart', () => { touching = true; }, { passive: true });
        box.addEventListener('touchend', () => { setTimeout(() => { touching = false; }, 400); }, { passive: true });
        if (coarse) {
            hint = document.createElement('div');
            hint.className = 'swipe-hint';
            hint.innerHTML = '<i class="fas fa-hand-pointer"></i> Swipe';
            box.before(hint);
            box.addEventListener('touchstart', () => hint.classList.add('gone'), { once: true, passive: true });
        }

        const real = () => [...box.children].filter((c) => !c.classList.contains('menu-clone'));
        const build = () => {
            const n = real().length;
            dots.innerHTML = '<span></span>'.repeat(n);
            update();
        };
        const update = () => {
            const kids = [...box.children];
            const n = real().length;
            dots.classList.toggle('off', box.scrollWidth <= box.clientWidth + 4 || n < 2);
            if (hint) hint.classList.toggle('none', dots.classList.contains('off'));
            if (!kids.length) return;
            const b = box.getBoundingClientRect();
            let best = 0, min = Infinity;
            kids.forEach((k, i) => {
                const d = Math.abs(k.getBoundingClientRect().left - b.left);
                if (d < min) { min = d; best = i; }
            });
            [...dots.children].forEach((d, i) => d.classList.toggle('on', i === best % n));
            kids.forEach((k, i) => k.classList.toggle('is-current', i === best));
            if (lastIdx !== best % n) { if (touching && lastIdx !== -1) buzz(6); lastIdx = best % n; }
        };
        dots.addEventListener('click', (e) => {
            const i = [...dots.children].indexOf(e.target);
            const item = real()[i];
            if (!item) return;
            buzz();
            const left = box.scrollLeft + item.getBoundingClientRect().left - box.getBoundingClientRect().left;
            box.scrollTo({ left, behavior: 'smooth' });
        });
        let tick = false;
        box.addEventListener('scroll', () => {
            if (tick) return;
            tick = true;
            requestAnimationFrame(() => { update(); tick = false; });
        }, { passive: true });
        addEventListener('resize', update);
        new MutationObserver(build).observe(box, { childList: true });
        build();
        setTimeout(update, 600);
    };
    ['.food-gallery', '.menu-grid', '#review-list'].forEach(carousel);

    /* Drag a finger across the stars to rate */
    const sr = $('.star-rating');
    if (sr) {
        let last = null;
        sr.addEventListener('touchmove', (e) => {
            const p = e.touches[0];
            const el = document.elementFromPoint(p.clientX, p.clientY);
            const st = el && el.closest('.star');
            if (st && st.dataset.value !== last) { last = st.dataset.value; st.click(); buzz(10); }
        }, { passive: true });
        sr.addEventListener('touchend', () => { last = null; });
    }

    /* Swipe down to close the photo viewer */
    const lb = $('#lightbox');
    if (lb) {
        const im = $('img', lb);
        let y0 = null;
        lb.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
        lb.addEventListener('touchmove', (e) => {
            if (y0 === null) return;
            const dy = e.touches[0].clientY - y0;
            if (dy > 0) {
                im.style.transition = 'none';
                im.style.transform = `translateY(${dy}px) scale(${1 - Math.min(dy / 900, 0.3)})`;
            }
        }, { passive: true });
        lb.addEventListener('touchend', (e) => {
            if (y0 === null) return;
            const dy = e.changedTouches[0].clientY - y0;
            im.style.transition = '';
            im.style.transform = '';
            if (dy > 90) lb.classList.remove('open');
            y0 = null;
        });
    }

    /* Share button (phone share sheet, or copy link) */
    const share = $('.share-btn');
    if (share) {
        share.addEventListener('click', async () => {
            const data = { title: 'Hotel Rama', text: 'Hotel Rama - A Taste of Love', url: location.href.split('#')[0] };
            try {
                if (navigator.share) await navigator.share(data);
                else { await navigator.clipboard.writeText(data.url); alert('Link copied!'); }
            } catch (err) { /* cancelled */ }
        });
    }
})();
