import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BlocHeaderComponent } from './bloc-header.component';

describe('BlocHeaderComponent', () => {
  let component: BlocHeaderComponent;
  let fixture: ComponentFixture<BlocHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BlocHeaderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BlocHeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
