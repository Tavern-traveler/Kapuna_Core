// Native diagnostic for the pinned llama.cpp b10242 Tekken fallback path.
// Input: one line per case, <UTF-8-text-hex> TAB <collapsed-regex-hex>.
// Unicode category collapse uses the exact generated b10242 tables.
// Output: comma-separated match/gap lengths in Unicode code points.

#include "llama-b10242-unicode-data.h"

#include <algorithm>
#include <cstdint>
#include <iostream>
#include <regex>
#include <stdexcept>
#include <string>
#include <vector>

enum UnicodeFlag : uint16_t {
    FLAG_UNDEFINED = 0x0001,
    FLAG_NUMBER = 0x0002,
    FLAG_LETTER = 0x0004,
    FLAG_ACCENT_MARK = 0x0010,
    FLAG_PUNCTUATION = 0x0020,
    FLAG_SYMBOL = 0x0040,
    FLAG_MASK_CATEGORIES = 0x00FF,
    FLAG_WHITESPACE = 0x0100
};

static int hex_value(char c) {
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    return -1;
}

static std::string from_hex(const std::string & value) {
    if (value.size() % 2 != 0) throw std::runtime_error("odd-length hex field");
    std::string out;
    out.reserve(value.size() / 2);
    for (size_t i = 0; i < value.size(); i += 2) {
        const int hi = hex_value(value[i]);
        const int lo = hex_value(value[i + 1]);
        if (hi < 0 || lo < 0) throw std::runtime_error("invalid hex field");
        out.push_back(static_cast<char>((hi << 4) | lo));
    }
    return out;
}

static std::vector<uint32_t> decode_utf8(const std::string & input) {
    std::vector<uint32_t> result;
    for (size_t i = 0; i < input.size();) {
        const uint8_t first = static_cast<uint8_t>(input[i]);
        uint32_t cp = 0;
        size_t count = 0;
        if (first < 0x80) { cp = first; count = 1; }
        else if ((first & 0xE0) == 0xC0) { cp = first & 0x1F; count = 2; }
        else if ((first & 0xF0) == 0xE0) { cp = first & 0x0F; count = 3; }
        else if ((first & 0xF8) == 0xF0) { cp = first & 0x07; count = 4; }
        else throw std::runtime_error("invalid UTF-8 leading byte");
        if (i + count > input.size()) throw std::runtime_error("truncated UTF-8 sequence");
        for (size_t j = 1; j < count; ++j) {
            const uint8_t next = static_cast<uint8_t>(input[i + j]);
            if ((next & 0xC0) != 0x80) throw std::runtime_error("invalid UTF-8 continuation");
            cp = (cp << 6) | (next & 0x3F);
        }
        if ((count == 2 && cp < 0x80) || (count == 3 && cp < 0x800) ||
            (count == 4 && cp < 0x10000) || cp > 0x10FFFF ||
            (cp >= 0xD800 && cp <= 0xDFFF)) {
            throw std::runtime_error("non-canonical UTF-8 sequence");
        }
        result.push_back(cp);
        i += count;
    }
    return result;
}

static uint16_t flags_for(uint32_t cp) {
    const auto begin = unicode_ranges_flags.begin();
    const auto end = unicode_ranges_flags.end();
    auto it = std::upper_bound(begin, end, cp,
        [](uint32_t value, const std::pair<uint32_t, uint16_t> & entry) {
            return value < entry.first;
        });
    uint16_t flags = FLAG_UNDEFINED;
    if (it != begin) {
        --it;
        flags = it->second;
    }
    if (unicode_set_whitespace.find(cp) != unicode_set_whitespace.end()) {
        flags |= FLAG_WHITESPACE;
    }
    return flags;
}

static std::string collapse_with_pinned_unicode_tables(const std::string & utf8) {
    const auto codepoints = decode_utf8(utf8);
    std::string collapsed;
    collapsed.reserve(codepoints.size());
    for (uint32_t cp : codepoints) {
        if (cp < 0x80) {
            collapsed.push_back(static_cast<char>(cp));
            continue;
        }
        const uint16_t flags = flags_for(cp);
        if (flags & FLAG_WHITESPACE) {
            collapsed.push_back(static_cast<char>(0x0B));
            continue;
        }
        switch (flags & FLAG_MASK_CATEGORIES) {
            case FLAG_NUMBER: collapsed.push_back(static_cast<char>(0xD1)); break;
            case FLAG_LETTER: collapsed.push_back(static_cast<char>(0xD2)); break;
            case FLAG_PUNCTUATION: collapsed.push_back(static_cast<char>(0xD3)); break;
            case FLAG_ACCENT_MARK: collapsed.push_back(static_cast<char>(0xD4)); break;
            case FLAG_SYMBOL: collapsed.push_back(static_cast<char>(0xD5)); break;
            default: collapsed.push_back(static_cast<char>(0xD0)); break;
        }
    }
    return collapsed;
}

int main() {
    std::string line;
    while (std::getline(std::cin, line)) {
        if (!line.empty() && line.back() == '\r') line.pop_back();
        try {
            const size_t tab = line.find('\t');
            if (tab == std::string::npos) throw std::runtime_error("missing tab separator");
            const std::string utf8 = from_hex(line.substr(0, tab));
            const std::string pattern = from_hex(line.substr(tab + 1));
            const std::string text = collapse_with_pinned_unicode_tables(utf8);

#ifdef _MSC_VER
            constexpr auto flags = std::regex_constants::ECMAScript;
#else
            constexpr auto flags = std::regex_constants::optimize | std::regex_constants::nosubs;
#endif
            const std::regex expression(pattern, flags);
            using Iterator = std::string::const_iterator;
            std::regex_iterator<Iterator> it(text.begin(), text.end(), expression);
            const std::regex_iterator<Iterator> end;

            size_t previous_end = 0;
            bool first = true;
            auto emit = [&](size_t length) {
                if (!first) std::cout << ',';
                std::cout << length;
                first = false;
            };
            while (it != end) {
                const auto match = *it;
                const size_t position = static_cast<size_t>(match.position());
                const size_t length = static_cast<size_t>(match.length());
                if (position > previous_end) emit(position - previous_end);
                emit(length);
                previous_end = position + length;
                ++it;
            }
            if (previous_end < text.size()) emit(text.size() - previous_end);
            if (first && !text.empty()) emit(text.size());
            std::cout << '\n';
        } catch (const std::exception & error) {
            std::cerr << error.what() << '\n';
            return 2;
        }
    }
    return 0;
}
