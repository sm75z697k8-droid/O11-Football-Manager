import type { Team } from "./model.ts";
export function Crest({ side }: { side: Team }) {
  return (
    <svg
      viewBox="0 0 50 56"
      aria-label={side ? "Vale" : "Northport"}
      role="img"
      className="crest"
    >
      <path
        d="M25 2Q37 7 47 7L46 28Q44 44 25 54Q6 44 4 28L3 7Q14 7 25 2Z"
        fill={side ? "#61c9fc" : "#e5162d"}
        stroke={side ? "#c2eaff" : "white"}
        strokeWidth="1.8"
      />
      <path
        d="M25 5Q37 10 44 9L43 27Q42 43 25 51Q9 42 7 27L6 9Q14 9 25 5Z"
        fill="none"
        stroke="#191b22"
        opacity=".24"
      />
      {side ? (
        <path
          fill="#071e32"
          d="M22 20L20 14L23 10L31 13L27 15L28 20L42 12L40 21L35 22L39 24L34 29L30 28L34 34L28 32L27 37L32 40L25 43L18 40L23 37L22 32L16 35L20 28L15 29L10 24L15 22L10 21L8 12Z"
        />
      ) : (
        <g fill="white">
          <path d="M11 29H40L35 35H16ZM24 12L32 14L26 16V27H14L24 18ZM28 17Q35 22 37 27H28Z" />
          <path
            d="M15 38q3 -3 6 0t6 0t6 0M19 42q3 -2 6 0t6 0"
            fill="none"
            stroke="white"
            strokeWidth="1.7"
          />
        </g>
      )}
    </svg>
  );
}
export function Brand() {
  return (
    <svg className="brand" role="img" aria-label="O11" viewBox="0 0 84 40">
      <path
        fill="currentColor"
        transform="translate(14 2) skewX(-19) scale(1 .9)"
        fillRule="evenodd"
        d="M11 0H25Q34 0 34 8V30Q34 40 23 40H8Q0 40 0 32V10Q0 0 11 0M12 10H22V30H12ZM38 4L53 0V40H41V11L38 12ZM57 4L72 0V40H60V11L57 12Z"
      />
    </svg>
  );
}
export function Card({ red = false }: { red?: boolean }) {
  return (
    <i
      aria-label={red ? "Sent off" : "Booked"}
      className={"card " + (red ? "sent" : "")}
      role="img"
    />
  );
}
