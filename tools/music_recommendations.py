"""Render Ben's approved nine-node recommendation sketch without rewriting it."""
import math


def recommendation_circle():
    icons = {
        'person': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="9" r="3" fill="currentColor" stroke="none"/><path d="M5.7 19c.7-6 11.9-6 12.6 0" fill="currentColor" stroke="none"/>',
        'music': '<path d="M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4"/>',
        'book': '<path d="M12 5C8 2 4 3 2 5v16c3-2 7-2 10 0 3-2 7-2 10 0V5c-2-2-6-3-10 0Zm0 0v16"/>',
        'heart': '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
        'signal': '<circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M8.5 8.5a5 5 0 0 0 0 7m7-7a5 5 0 0 1 0 7M5.7 5.7a9 9 0 0 0 0 12.6m12.6-12.6a9 9 0 0 1 0 12.6M3 3a13 13 0 0 0 0 18M21 3a13 13 0 0 1 0 18"/>',
        'sliders': '<path d="M2 5h13m4 0h3M2 12h4m4 0h12M2 19h11m4 0h5"/><circle cx="17" cy="5" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="15" cy="19" r="2"/>',
        'tv': '<rect x="2" y="3" width="20" height="15" rx="1.5"/><path d="M8 22h8m-6-15 6 3.5-6 3.5Z"/><path d="m10 7 6 3.5-6 3.5Z" fill="currentColor" stroke="none"/>',
        'gift': '<rect x="4" y="10" width="16" height="12" rx="1"/><rect x="2" y="6" width="20" height="5" rx="1"/><path d="M12 6v16m0-16C6 7 4 4 6 2c3-2 6 1 6 4Zm0 0c6 1 8-2 6-4-3-2-6 1-6 4Z"/>',
        'care': '<circle cx="12" cy="12" r="10"/><path d="M12 18 6.8 13a3.2 3.2 0 0 1 4.5-4.5l.7.7.7-.7a3.2 3.2 0 0 1 4.5 4.5Z" fill="currentColor" stroke="none"/>',
    }
    # Positions leave the original circular connector intact while using the
    # laptop's width for the text. Consecutive boxes never overlap.
    nodes = [
        ('person', 'Self check-in', 'Mood + HR · HRV · BP · SpO₂<br>Oxytocin · Cortisol', 450, 8, 300, 138),
        ('music', 'Music features', 'Rhythm · Melody · Lyrics, plus more', 765, 104, 290, 116),
        ('book', 'Story and meaning', 'Hero’s Journey<br>Mindfulness · Dadirri<br>Maslow’s hierarchy of needs', 852, 249, 300, 150),
        ('heart', 'Mental health', 'Mood · Emotion<br>Clinical diagnosis via eHealth', 822, 439, 290, 124),
        ('signal', 'Trauma-informed music<br>recommendations', '', 625, 574, 305, 108),
        ('sliders', 'Adaptive experience', 'EMDR · Brain entrainment<br>Subaudible mantra', 285, 566, 295, 126),
        ('tv', 'Watch live music<br>television together', '', 88, 439, 290, 124),
        ('gift', 'Rewards', '', 140, 271, 208, 100),
        ('care', 'Referral pathways', 'Live community · Live support<br>Live clinicians', 145, 104, 290, 126),
    ]
    cards = []
    for i, (icon, title, subtext, x, y, w, h) in enumerate(nodes):
        detail = f'<p>{subtext}</p>' if subtext else ''
        cards.append(f'''<li class="recommendation-node" style="--x:{x/12:.4f}%;--y:{y/7:.4f}%;--w:{w/12:.4f}%;--h:{h/7:.4f}%;--step:{i}"><span class="recommendation-number" aria-hidden="true">{i+1}</span><svg class="recommendation-icon" viewBox="0 0 24 24" aria-hidden="true">{icons[icon]}</svg><h3>{title}</h3>{detail}</li>''')
    def point(angle):
        a = math.radians(angle)
        return (600 + 255*math.sin(a), 330 - 255*math.cos(a))
    arcs = []
    for i, angle in enumerate([38, 70, 112, 155, 180, 205, 248, 290, 322]):
        a, b = point(i*40), point((i+1)*40)
        x, y = point(angle)
        arcs.append(f'''<g class="recommendation-connection" style="--step:{i}"><path class="recommendation-arc" pathLength="1" d="M{a[0]:.3f} {a[1]:.3f}A255 255 0 0 1 {b[0]:.3f} {b[1]:.3f}"/><path class="recommendation-arrow" d="m-8-5 8 5-8 5" transform="translate({x:.3f} {y:.3f}) rotate({angle})"/></g>''')
    return f'''<section id="recommendations" class="section recommendation-section" aria-labelledby="recommendation-title">
<div class="recommendation-panel">
<div class="recommendation-diagram">
<svg class="recommendation-orbit" viewBox="0 0 1200 700" aria-hidden="true">{''.join(arcs)}</svg>
<div class="recommendation-centre"><img src="/informatics/research/learning/music/recommendations-flower.png" width="192" height="192" alt="" loading="lazy"><h2 id="recommendation-title">How we recommend music</h2></div>
<ol class="recommendation-nodes">{''.join(cards)}</ol>
</div>
</div>
<div class="recommendation-footer"><p>Private and secure – you own your data</p><button class="recommendation-replay" type="button" aria-label="Replay recommendation animation" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10a9 9 0 1 1 1 8M3 4v6h6"/></svg><span>Replay</span></button></div>
</section>'''
