// Minimal std::regex execution harness for the pinned llama.cpp b10242 fallback path.
// Input: one line per case, <collapsed-text-hex> TAB <collapsed-regex-hex>.
// Output: comma-separated match/gap lengths in code-point units (the collapsed
// representation contains exactly one byte per original Unicode code point).
// Regex flags mirror unicode_regex_split_stl() in llama.cpp b10242.

#include <cstdint>
#include <iostream>
#include <regex>
#include <sstream>
#include <stdexcept>
#include <string>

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

int main() {
    std::string line;
    while (std::getline(std::cin, line)) {
        try {
            const size_t tab = line.find('\t');
            if (tab == std::string::npos) throw std::runtime_error("missing tab separator");
            const std::string text = from_hex(line.substr(0, tab));
            const std::string pattern = from_hex(line.substr(tab + 1));

#ifdef _MSC_VER
            // Exact platform branch used by llama.cpp b10242 on MSVC.
            constexpr auto flags = std::regex_constants::ECMAScript;
#else
            // Exact platform branch used by llama.cpp b10242 outside MSVC.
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
            if (first) emit(text.size());
            std::cout << '\n';
        } catch (const std::exception & error) {
            std::cerr << error.what() << '\n';
            return 2;
        }
    }
    return 0;
}
