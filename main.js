const section = document.querySelector(".animation-section");
const scenes = document.querySelectorAll(".scene");

function updateAnimation() {
  const rect = section.getBoundingClientRect();

  const scrollProgress = Math.max(
    0,
    Math.min(
      1,
      -rect.top / (section.offsetHeight - window.innerHeight)
    )
  );

  const activeScene = Math.min(
    scenes.length - 1,
    Math.floor(scrollProgress * scenes.length)
  );

  scenes.forEach((scene, index) => {
    scene.classList.toggle(
      "active",
      index === activeScene
    );
  });
}

window.addEventListener("scroll", updateAnimation, {
  passive: true
});

window.addEventListener("resize", updateAnimation);

updateAnimation();

const div = document.getElementById('jsCursor');
div.addEventListener('mouseover', function() {
    div.style.cursor = 'pointer';
});

div.addEventListener('mouseout', function() {
    div.style.cursor = 'default';
});
