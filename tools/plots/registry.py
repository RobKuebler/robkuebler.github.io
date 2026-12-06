REG = []

def figure(src, alt, origin="code", note="", labels=None):
    """src: the old image path as in the article ('img/xyz.webp'). origin: 'code' | 'approx'. note: shown on the review page."""
    def deco(fn):
        REG.append({"src": src, "alt": alt, "origin": origin, "note": note, "labels": labels, "fn": fn})
        return fn
    return deco
